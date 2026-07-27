import os
import numpy as np
import json
from pathlib import Path

class StandaloneBrainAtlasHTML:
    def __init__(self, resolution=25, cache_dir='atlas_cache'):
        """
        初始化脑图谱查看器
        
        参数:
            resolution: CCF图谱分辨率（微米），默认25
            cache_dir: 缓存目录，用于存储下载的数据
        """
        self.resolution = resolution
        self.cache_dir = cache_dir
        
        # 创建缓存目录
        os.makedirs(cache_dir, exist_ok=True)
        
        # 加载数据
        # 直接导入AllenSDK，不使用try-except
        from allensdk.core.reference_space_cache import ReferenceSpaceCache
        
        # 使用正确的参数初始化ReferenceSpaceCache
        # 注意：manifest_file参数可能是必需的
        manifest_file = os.path.join(cache_dir, 'manifest.json')
        self.reference_space_cache = ReferenceSpaceCache(
            resolution, 
            reference_space_key='annotation/ccf_2017',
            manifest=manifest_file
        )
        print("使用AllenSDK加载数据")
        
        # 预加载一些数据，确保能够正常工作
        self.structure_tree = self.load_structure_tree()
        self.template_shape = self.load_template_shape()
        self.slices_data = None  # 将在导出时按需加载
        
    def load_structure_tree(self):
        """加载结构树数据"""
        cache_path = os.path.join(self.cache_dir, 'structure_tree.json')
        
        if os.path.exists(cache_path):
            with open(cache_path, 'r') as f:
                return json.load(f)
        
        # 使用AllenSDK加载
        tree = self.reference_space_cache.get_structure_tree()
        structures = tree.get_structures_by_set_id([1])  # 获取所有结构
        
        # 处理数据
        structure_tree = {}
        for structure in structures:
            structure_tree[structure['id']] = {
                'id': structure['id'],
                'name': structure['name'],
                'acronym': structure['acronym'],
                'parent_id': structure.get('parent_structure_id')
            }
        
        # 保存到缓存
        with open(cache_path, 'w') as f:
            json.dump(structure_tree, f)
        
        return structure_tree
    
    def load_template_shape(self):
        """加载模板形状"""
        cache_path = os.path.join(self.cache_dir, f'template_shape_{self.resolution}.json')
        
        if os.path.exists(cache_path):
            with open(cache_path, 'r') as f:
                return json.load(f)
        
        # 从AllenSDK加载
        reference_space = self.reference_space_cache.get_reference_space()
        annotation_volume = reference_space.annotation
        shape = annotation_volume.shape
        
        # 保存到缓存
        with open(cache_path, 'w') as f:
            json.dump(shape, f)
        
        return shape
        
    def load_slice_data(self, slice_idx):
        """加载单个切片的数据"""
        cache_path = os.path.join(self.cache_dir, f'slice_{slice_idx}_{self.resolution}.npz')
        
        if os.path.exists(cache_path):
            try:
                # 使用allow_pickle=True加载包含None值的数组
                data = np.load(cache_path, allow_pickle=True)
                return {
                    'index': slice_idx,
                    'template': data['template'].tolist(),
                    'annotation': data['annotation'].tolist(),
                    'contours_x': data['contours_x'].tolist(),
                    'contours_y': data['contours_y'].tolist(),
                    'bregma': float(data['bregma']),
                    'ccf_ap': int(slice_idx * self.resolution)
                }
            except Exception as e:
                print(f"加载缓存数据失败: {e}，重新生成数据")
                # 如果加载缓存失败，删除可能损坏的缓存文件
                os.remove(cache_path)
                # 继续执行下面的代码重新生成数据
        
        # 从AllenSDK加载
        reference_space = self.reference_space_cache.get_reference_space()
        template_volume = self.reference_space_cache.get_template_volume()
        annotation_volume = reference_space.annotation
        
        # 获取冠状面切片
        template_slice = template_volume[slice_idx, :, :]
        annotation_slice = annotation_volume[slice_idx, :, :]
        
        # 生成轮廓线
        contours_x, contours_y = self.generate_contours(annotation_slice)
        
        # 计算Bregma坐标
        # 在25微米分辨率下，Bregma AP坐标约为5.4到-8.2mm
        bregma = 5.4 - (slice_idx / self.template_shape[0]) * 13.6
        
        # 保存到缓存 - 注意：不再保存包含None的数组
        # 而是将None替换为np.nan，这样可以避免pickle问题
        contours_x_clean = np.array([np.nan if x is None else x for x in contours_x])
        contours_y_clean = np.array([np.nan if y is None else y for y in contours_y])
        
        np.savez_compressed(
            cache_path,
            template=template_slice,
            annotation=annotation_slice,
            contours_x=contours_x_clean,
            contours_y=contours_y_clean,
            bregma=bregma
        )
        
        # 返回原始数据（包含None）
        return {
            'index': slice_idx,
            'template': template_slice.tolist(),
            'annotation': annotation_slice.tolist(),
            'contours_x': contours_x.tolist(),
            'contours_y': contours_y.tolist(),
            'bregma': float(bregma),
            'ccf_ap': int(slice_idx * self.resolution)
        }
    
    def generate_contours(self, annotation_slice):
        """从注释切片生成轮廓线"""
        from skimage import measure
        
        # 创建二值掩码
        mask = (annotation_slice > 0).astype(np.uint8)
        
        # 寻找轮廓
        contours = measure.find_contours(mask, 0.5)
        
        contours_x = []
        contours_y = []
        
        # 处理每个轮廓
        for contour in contours:
            for y, x in contour:
                contours_y.append(y)
                contours_x.append(x)
            # 添加None分隔符，用于绘图时分隔不同轮廓
            contours_x.append(None)
            contours_y.append(None)
        
        return np.array(contours_x, dtype=object), np.array(contours_y, dtype=object)
    
    def export_standalone_html(self, filename='brain_atlas_viewer.html', sample_step=5):
        """
        导出独立的HTML文件
        
        参数:
            filename: 输出的HTML文件名
            sample_step: 切片采样步长，用于减少数据量
        """
        # 加载切片数据
        slices_data = []
        total_slices = self.template_shape[0]
        for i in range(0, total_slices, sample_step):
            print(f"处理切片 {i+1}/{total_slices}...")
            slices_data.append(self.load_slice_data(i))
        
        # 压缩数据
        print("序列化数据...")
        slices_json = json.dumps(slices_data)
        structures_json = json.dumps(self.structure_tree)
        
        # 读取模板文件
        script_dir = os.path.dirname(os.path.abspath(__file__))
        
        # 尝试读取外部模板文件
        try:
            with open(os.path.join(script_dir, 'template.html'), 'r', encoding='utf-8') as f:
                html_template = f.read()
            
            with open(os.path.join(script_dir, 'styles.css'), 'r', encoding='utf-8') as f:
                css_content = f.read()
            
            with open(os.path.join(script_dir, 'script.js'), 'r', encoding='utf-8') as f:
                js_content = f.read()
                
            print("使用外部模板文件")
        except FileNotFoundError:
            print("未找到外部模板文件")
            raise FileNotFoundError("未找到模板文件，请确保template.html、styles.css和script.js在同一目录下")
        
        # 替换模板中的占位符
        print("生成HTML内容...")
        html_content = html_template.replace('{{STYLES_CONTENT}}', css_content)
        html_content = html_content.replace('{{SCRIPT_CONTENT}}', js_content)
        html_content = html_content.replace('{{RESOLUTION}}', str(self.resolution))
        html_content = html_content.replace('{{TEMPLATE_SHAPE}}', json.dumps(self.template_shape))
        html_content = html_content.replace('{{SLICES_DATA}}', slices_json)
        html_content = html_content.replace('{{STRUCTURE_TREE}}', structures_json)
        
        # 写入文件
        print(f"写入文件 {filename}...")
        with open(filename, 'w', encoding='utf-8') as f:
            f.write(html_content)
        
        print(f"已导出到 {filename}")

# 使用方法
if __name__ == "__main__":
    atlas = StandaloneBrainAtlasHTML(resolution=25, cache_dir='atlas_cache')
    atlas.export_standalone_html(filename='brain_atlas_viewer.html', sample_step=5)