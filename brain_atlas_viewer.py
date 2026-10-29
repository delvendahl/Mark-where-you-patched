import os
import json
import base64
import zlib
import numpy as np
from pathlib import Path

class StandaloneBrainAtlasHTML:
    def __init__(self, resolution=25, cache_dir='atlas_cache'):
        """
        初始化矢状面脑图谱查看器（只使用轮廓，不使用模板图像）
        
        参数:
            resolution: CCF图谱分辨率（微米），默认25
            cache_dir: 缓存目录，用于存储下载的数据
        """
        self.resolution = resolution
        self.cache_dir = cache_dir
        
        os.makedirs(cache_dir, exist_ok=True)
        
        from allensdk.core.reference_space_cache import ReferenceSpaceCache
        
        manifest_file = os.path.join(cache_dir, 'manifest.json')
        self.reference_space_cache = ReferenceSpaceCache(
            resolution, 
            reference_space_key='annotation/ccf_2017',
            manifest=manifest_file
        )
        print("使用AllenSDK加载数据")
        
        self.structure_tree = self.load_structure_tree()
        self.template_shape = self.load_template_shape()
        
    def load_structure_tree(self):
        """加载结构树数据"""
        cache_path = os.path.join(self.cache_dir, 'structure_tree.json')
        
        if os.path.exists(cache_path):
            with open(cache_path, 'r') as f:
                return json.load(f)
        
        tree = self.reference_space_cache.get_structure_tree()
        structures = tree.get_structures_by_set_id([1])
        
        structure_tree = {}
        for structure in structures:
            structure_tree[structure['id']] = {
                'id': structure['id'],
                'name': structure['name'],
                'acronym': structure['acronym'],
                'parent_id': structure.get('parent_structure_id')
            }
        
        with open(cache_path, 'w') as f:
            json.dump(structure_tree, f)
        
        return structure_tree
    
    def load_template_shape(self):
        """加载注释体积形状"""
        cache_path = os.path.join(self.cache_dir, f'template_shape_{self.resolution}.json')
        
        if os.path.exists(cache_path):
            with open(cache_path, 'r') as f:
                return json.load(f)
        
        reference_space = self.reference_space_cache.get_reference_space()
        annotation_volume = reference_space.annotation
        shape = list(annotation_volume.shape)
        
        with open(cache_path, 'w') as f:
            json.dump(shape, f)
        
        return shape
        
    def load_slice_data(self, slice_idx):
        """加载单个矢状面切片的数据 (ML slice_idx)"""
        cache_path = os.path.join(self.cache_dir, f'sagittal_slice_{slice_idx}_{self.resolution}.npz')
        
        if os.path.exists(cache_path):
            try:
                data = np.load(cache_path, allow_pickle=True)
                contours_x = [None if np.isnan(x) else float(x) for x in data['contours_x']]
                contours_y = [None if np.isnan(y) else float(y) for y in data['contours_y']]
                return {
                    'index': slice_idx,
                    'annotation': data['annotation'].tolist(),
                    'contours_x': contours_x,
                    'contours_y': contours_y,
                    'bregma': float(data['bregma']),
                    'ccf_ml': int(slice_idx * self.resolution)
                }
            except Exception as e:
                print(f"加载缓存数据失败: {e}，重新生成数据")
                if os.path.exists(cache_path):
                    os.remove(cache_path)
        
        reference_space = self.reference_space_cache.get_reference_space()
        annotation_volume = reference_space.annotation
        
        # 获取矢状面切片 (ML = slice_idx), 轴分布: [AP, DV] -> shape (528, 320)
        annotation_slice = annotation_volume[:, :, slice_idx]
        
        contours_x, contours_y = self.generate_contours(annotation_slice)
        
        # 计算 Bregma ML (mm): CCF ML midline is at index 228 (228 * 25 = 5700 μm)
        # ML coordinate relative to midline in mm
        bregma_ml = (slice_idx - 228) * 0.025
        
        contours_x_clean = np.array([np.nan if x is None else x for x in contours_x], dtype=float)
        contours_y_clean = np.array([np.nan if y is None else y for y in contours_y], dtype=float)
        
        np.savez_compressed(
            cache_path,
            annotation=annotation_slice,
            contours_x=contours_x_clean,
            contours_y=contours_y_clean,
            bregma=bregma_ml
        )
        
        return {
            'index': slice_idx,
            'annotation': annotation_slice.tolist(),
            'contours_x': contours_x,
            'contours_y': contours_y,
            'bregma': float(bregma_ml),
            'ccf_ml': int(slice_idx * self.resolution)
        }
    
    def generate_contours(self, annotation_slice):
        """从矢状面注释切片按脑区生成轮廓线"""
        from skimage import measure
        
        contours_x = []
        contours_y = []
        
        unique_ids = np.unique(annotation_slice)
        unique_ids = unique_ids[unique_ids > 0]
        
        for rid in unique_ids:
            mask = (annotation_slice == rid)
            contours = measure.find_contours(mask, 0.5)
            for contour in contours:
                # contour index 0 is AP (rows), index 1 is DV (cols)
                for ap, dv in contour:
                    contours_x.append(round(float(ap), 2))
                    contours_y.append(round(float(dv), 2))
                contours_x.append(None)
                contours_y.append(None)

        return contours_x, contours_y
    
    def export_standalone_html(self, filename='brain_atlas_viewer.html', sample_step=5):
        """
        导出独立的HTML文件
        """
        slices_data = []
        # Total ML slices = self.template_shape[2] (456)
        total_slices = self.template_shape[2]
        for i in range(0, total_slices, sample_step):
            print(f"处理矢状面切片 {i+1}/{total_slices}...")
            slices_data.append(self.load_slice_data(i))
        
        print("压缩与序列化数据...")
        slices_json = json.dumps(slices_data)
        compressed_bytes = zlib.compress(slices_json.encode('utf-8'))
        slices_b64 = base64.b64encode(compressed_bytes).decode('ascii')

        structures_json = json.dumps(self.structure_tree)
        
        script_dir = os.path.dirname(os.path.abspath(__file__))
        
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
        
        print("生成HTML内容...")
        html_content = html_template.replace('{{STYLES_CONTENT}}', css_content)
        html_content = html_content.replace('{{SCRIPT_CONTENT}}', js_content)
        html_content = html_content.replace('{{RESOLUTION}}', str(self.resolution))
        html_content = html_content.replace('{{TEMPLATE_SHAPE}}', json.dumps(self.template_shape))
        html_content = html_content.replace('{{SLICES_DATA_COMPRESSED}}', slices_b64)
        html_content = html_content.replace('{{STRUCTURE_TREE}}', structures_json)
        
        print(f"写入文件 {filename}...")
        with open(filename, 'w', encoding='utf-8') as f:
            f.write(html_content)
        
        print(f"已导出到 {filename}")

if __name__ == "__main__":
    atlas = StandaloneBrainAtlasHTML(resolution=25, cache_dir='atlas_cache')
    atlas.export_standalone_html(filename='brain_atlas_viewer.html', sample_step=5)