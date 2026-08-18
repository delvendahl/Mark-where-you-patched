// 全局变量
let currentSliceIdx = 0;
let currentClick = null;
let recordedPoints = [];
let editingPointId = null;
let showContours = true;
let currentXRange = null;
let currentYRange = null;
let zoomLevel = 1.0;
let searchHighlightedRegion = null;
let currentSearchResults = [];
let currentLanguage = 'en';

// DOM 元素
const plotDiv = document.getElementById('plotDiv');
const noteModal = document.getElementById('noteModal');
const noteInput = document.getElementById('noteInput');
const charCount = document.getElementById('charCount');
const editNoteModal = document.getElementById('editNoteModal');
const editNoteInput = document.getElementById('editNoteInput');
const editCharCount = document.getElementById('editCharCount');
const importModal = document.getElementById('importModal');
const settingsModal = document.getElementById('settingsModal');
const exportImageModal = document.getElementById('exportImageModal');
const exportSvgModal = document.getElementById('exportSvgModal');

// 设置滑块范围 (ML 轴切片)
document.getElementById('sliceSlider').max = slicesData.length - 1;
currentSliceIdx = Math.floor(slicesData.length / 2);
document.getElementById('sliceSlider').value = currentSliceIdx;

// 外观设置
let appearanceSettings = {
    currentClickColor: '#FF0000',
    recordedPointColor: '#00AA00',
    contourColor: '#0000FF',
    currentClickSymbol: 'circle',
    recordedPointSymbol: 'circle',
    currentClickSize: 12,
    recordedPointSize: 10,
    contourWidth: 1.5
};

// 字符计数器
noteInput.addEventListener('input', function() {
    charCount.textContent = this.value.length;
});

editNoteInput.addEventListener('input', function() {
    editCharCount.textContent = this.value.length;
});

// 翻译
const translations = {
    'en': {
        mainTitle: 'Mark where you patched',
        subtitle: 'Allen CCF 3D Mouse Brain Atlas (Sagittal Contours)',
        searchLabel: 'Search Brain Regions',
        searchPlaceholder: 'Enter region name or acronym',
        searchBtn: 'Search',
        clearSearch: 'Clear',
        sliceLabel: 'Sagittal Slice (ML)',
        showContours: 'Show Contours',
        confirmRecord: 'Record Point',
        clearAll: 'Clear All',
        exportCsv: 'Export CSV',
        exportJson: 'Export JSON',
        importJson: 'Import JSON',
        resetZoom: 'Reset Zoom',
        settings: 'Settings',
        exportImage: 'Export Image',
        exportSvg: 'Export SVG',
        noRecordText: 'No records',
        clickPrompt: 'Click on image to view location info...',
        enterSearchTerm: 'Please enter a search term',
        noResults: 'No matching regions found',
        searchResults: 'Search Results',
        foundIn: 'Found in',
        slices: 'slices',
        goToSlice: 'Go to slice',
        region: 'Region',
        structureId: 'Structure ID',
        pixelCoord: 'Pixel Coordinates (AP, DV, ML)',
        ccfCoord: 'CCF Coordinates (μm)',
        bregmaCoord: 'Bregma Coordinates (mm)',
        point: 'Point',
        recorded: 'Recorded',
        note: 'Note',
        confirmDelete: 'Delete this point?',
        confirmClear: 'Are you sure to clear all records?',
        cleared: 'All records cleared',
        noData: 'No data to export',
        importSuccess: 'Successfully imported',
        importError: 'Import failed',
        points: 'points',
        edit: 'Edit',
        delete: 'Delete'
    },
    'zh': {
        mainTitle: 'Mark where you patched',
        subtitle: 'Allen CCF 3D 小鼠脑图谱 (矢状面轮廓)',
        searchLabel: '搜索脑区',
        searchPlaceholder: '输入脑区名称或缩写',
        searchBtn: '搜索',
        clearSearch: '清除',
        sliceLabel: '矢状切片 (ML)',
        showContours: '显示轮廓',
        confirmRecord: '记录坐标',
        clearAll: '清除全部',
        exportCsv: '导出CSV',
        exportJson: '导出JSON',
        importJson: '导入JSON',
        resetZoom: '重置缩放',
        settings: '设置',
        exportImage: '导出图像',
        exportSvg: '导出SVG',
        noRecordText: '暂无记录',
        clickPrompt: '点击图像查看位置信息...',
        enterSearchTerm: '请输入搜索词',
        noResults: '未找到匹配的脑区',
        searchResults: '搜索结果',
        foundIn: '出现在',
        slices: '个切片中',
        goToSlice: '前往切片',
        region: '脑区',
        structureId: '结构ID',
        pixelCoord: '像素坐标 (AP, DV, ML)',
        ccfCoord: 'CCF坐标 (μm)',
        bregmaCoord: 'Bregma坐标 (mm)',
        point: '坐标点',
        recorded: '已记录',
        note: '备注',
        confirmDelete: '删除此坐标点?',
        confirmClear: '确定清除所有记录?',
        cleared: '已清除所有记录',
        noData: '没有数据可导出',
        importSuccess: '成功导入',
        importError: '导入失败',
        points: '个坐标点',
        edit: '编辑',
        delete: '删除'
    }
};

// 更新语言
function updateLanguage(lang) {
    currentLanguage = lang;
    const t = translations[lang];
    
    document.getElementById('mainTitle').textContent = t.mainTitle;
    document.getElementById('subtitle').textContent = t.subtitle;
    document.getElementById('searchLabel').textContent = t.searchLabel;
    document.getElementById('searchInput').placeholder = t.searchPlaceholder;
    document.getElementById('searchBtnText').textContent = t.searchBtn;
    document.getElementById('clearSearchText').textContent = t.clearSearch;
    document.getElementById('sliceLabel').textContent = t.sliceLabel;
    document.getElementById('contourLabel').textContent = t.showContours;
    document.getElementById('confirmBtnText').textContent = t.confirmRecord;
    document.getElementById('clearBtnText').textContent = t.clearAll;
    document.getElementById('exportBtnText').textContent = t.exportCsv;
    document.getElementById('exportJsonText').textContent = t.exportJson;
    document.getElementById('importJsonText').textContent = t.importJson;
    document.getElementById('resetZoomText').textContent = t.resetZoom;
    document.getElementById('settingsText').textContent = t.settings;
    document.getElementById('exportImageText').textContent = t.exportImage;
    document.getElementById('exportSvgText').textContent = t.exportSvg;
    
    updateTable();
    updateSliceInfo();
}

// ========== 搜索功能 ==========
function searchBrainRegion() {
    const searchTerm = document.getElementById('searchInput').value.trim().toLowerCase();
    
    if (!searchTerm) {
        alert(translations[currentLanguage].enterSearchTerm);
        return;
    }
    
    const matchedRegions = {};
    
    Object.entries(structureTree).forEach(([id, info]) => {
        const name = info.name.toLowerCase();
        const acronym = info.acronym.toLowerCase();
        
        if (name.includes(searchTerm) || acronym.includes(searchTerm)) {
            matchedRegions[id] = {
                ...info,
                slices: []
            };
        }
    });
    
    if (Object.keys(matchedRegions).length === 0) {
        displaySearchResults([]);
        return;
    }
    
    // 查找每个匹配脑区出现的矢状面切片
    slicesData.forEach((sliceData, idx) => {
        Object.keys(matchedRegions).forEach(regionId => {
            const id = parseInt(regionId);
            const hasRegion = sliceData.annotation.some(row => 
                row.some(val => val === id)
            );
            
            if (hasRegion) {
                matchedRegions[regionId].slices.push(sliceData.index);
            }
        });
    });
    
    currentSearchResults = Object.entries(matchedRegions)
        .map(([id, info]) => ({
            id: parseInt(id),
            ...info
        }))
        .filter(region => region.slices.length > 0)
        .sort((a, b) => b.slices.length - a.slices.length);
    
    displaySearchResults(currentSearchResults);
}

// 显示搜索结果
function displaySearchResults(results) {
    const resultsDiv = document.getElementById('searchResults');
    const t = translations[currentLanguage];
    
    if (results.length === 0) {
        resultsDiv.innerHTML = `
            <div class="no-results">
                ${t.noResults}
            </div>
        `;
        resultsDiv.style.display = 'block';
        return;
    }
    
    resultsDiv.innerHTML = `
        <div class="search-results-header">
            <span>${t.searchResults}</span>
            <span class="result-badge">${results.length}</span>
        </div>
        ${results.map(region => `
            <div class="search-result-item" onclick="goToRegion(${region.id}, ${region.slices[0]})">
                <strong>${region.acronym} - ${region.name}</strong>
                <div class="search-result-details">
                    <span>${t.foundIn} <strong>${region.slices.length}</strong> ${t.slices}</span>
                    <span style="color: var(--primary-color);">→ ${t.goToSlice} ${region.slices[0]}</span>
                </div>
            </div>
        `).join('')}
    `;
    
    resultsDiv.style.display = 'block';
}

// 跳转到指定脑区
function goToRegion(regionId, sliceIdx) {
    const sliceDataIndex = slicesData.findIndex(s => s.index === sliceIdx);
    
    if (sliceDataIndex === -1) {
        console.error(`Slice with index ${sliceIdx} not found in slicesData`);
        return;
    }
    
    currentSliceIdx = sliceDataIndex;
    document.getElementById('sliceSlider').value = sliceDataIndex;
    
    searchHighlightedRegion = regionId;
    
    updatePlot();
    
    document.getElementById('plotDiv').scrollIntoView({ behavior: 'smooth', block: 'center' });
    
    const regionInfo = structureTree[regionId];
    const t = translations[currentLanguage];
    document.getElementById('infoContent').innerHTML = `
        <div style="padding: 15px; background: rgba(52, 152, 219, 0.1); border-radius: 6px; border-left: 4px solid var(--primary-color);">
            <strong style="font-size: 1.1em; color: var(--primary-color);">${t.region || 'Region'}:</strong><br>
            <span style="font-size: 1.2em; font-weight: 600;">${regionInfo.name}</span><br>
            <span style="color: var(--text-light);">(${regionInfo.acronym})</span><br><br>
            <strong>${t.structureId || 'Structure ID'}:</strong> ${regionId}<br>
            <strong>Slice (ML):</strong> ${sliceIdx}<br>
            <strong>Bregma ML:</strong> ${slicesData[sliceDataIndex].bregma.toFixed(2)} mm
        </div>
    `;
}

// 清除搜索
function clearSearch() {
    document.getElementById('searchInput').value = '';
    document.getElementById('searchResults').style.display = 'none';
    searchHighlightedRegion = null;
    currentSearchResults = [];
    updatePlot();
    
    const t = translations[currentLanguage];
    document.getElementById('infoContent').innerHTML = `<span id="clickPrompt">${t.clickPrompt || 'Click on image to view location info...'}</span>`;
}

function updateZoomIndicator() {
    document.getElementById('zoomIndicator').textContent = 
        `Zoom: ${Math.round(zoomLevel * 100)}%`;
}

function createPlot() {
    const sliceData = slicesData[currentSliceIdx];
    const traces = [];

    const apSize = templateShape[0]; // 528 (AP)
    const dvSize = templateShape[1]; // 320 (DV)

    // 构建透明层以实现完美的 hover / click (AP x DV)
    // hoverTextMatrix shape: [dvSize][apSize]
    const hoverTextMatrix = [];
    const zDummy = [];

    for (let i = 0; i < dvSize; i++) {
        const hoverRow = [];
        const zRow = [];
        const dv = dvSize - 1 - i; // DV = 0 (Dorsal) at top (y = 319)

        for (let ap = 0; ap < apSize; ap++) {
            const structureId = sliceData.annotation[ap][dv];
            const structureInfo = structureTree[structureId] || {
                name: 'Background',
                acronym: ''
            };
            
            const hoverText = structureInfo.acronym 
                ? `<b>${structureInfo.name}</b><br>(${structureInfo.acronym})<br>AP: ${ap} | DV: ${dv}`
                : `AP: ${ap} | DV: ${dv}`;
            
            hoverRow.push(hoverText);
            zRow.push(structureId > 0 ? 1 : 0);
        }
        hoverTextMatrix.push(hoverRow);
        zDummy.push(zRow);
    }
    
    // 基础交互层：使用100%透明 Heatmap 响应鼠标 hover 和 click
    traces.push({
        z: zDummy,
        type: 'heatmap',
        colorscale: [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0)']],
        showscale: false,
        text: hoverTextMatrix,
        hovertemplate: '%{text}<extra></extra>',
        hoverlabel: {
            bgcolor: 'rgba(0,0,0,0.85)',
            bordercolor: 'white',
            font: { 
                size: 13, 
                color: 'white', 
                family: 'Arial, sans-serif' 
            }
        },
        name: 'Brain Regions'
    });
    
    // 轮廓线 trace
    if (showContours) {
        traces.push({
            x: sliceData.contours_x,
            y: sliceData.contours_y,
            mode: 'lines',
            line: { color: appearanceSettings.contourColor, width: appearanceSettings.contourWidth },
            hoverinfo: 'skip',
            name: 'Contours'
        });
    }
    
    // 高亮脑区
    if (searchHighlightedRegion !== null) {
        const highlightX = [];
        const highlightY = [];
        
        for (let i = 0; i < dvSize; i++) {
            const dv = dvSize - 1 - i;
            for (let ap = 0; ap < apSize; ap++) {
                const structureId = sliceData.annotation[ap][dv];
                if (structureId === searchHighlightedRegion) {
                    highlightX.push(ap);
                    highlightY.push(i);
                }
            }
        }
        
        if (highlightX.length > 0) {
            traces.push({
                x: highlightX,
                y: highlightY,
                mode: 'markers',
                marker: {
                    size: 4,
                    color: 'rgba(255, 255, 0, 0.5)',
                    symbol: 'square'
                },
                hoverinfo: 'skip',
                name: 'Highlighted Region'
            });
        }
    }
    
    // 当前点击标记
    traces.push({
        x: [],
        y: [],
        mode: 'markers',
        marker: {
            size: appearanceSettings.currentClickSize,
            color: appearanceSettings.currentClickColor,
            symbol: appearanceSettings.currentClickSymbol,
            line: { width: 2, color: appearanceSettings.currentClickColor }
        },
        hoverinfo: 'skip',
        name: 'Current Click'
    });
    
    // 已记录点标记
    const currentSlicePoints = recordedPoints.filter(p => p.pixel[2] === sliceData.index);
    const recordX = currentSlicePoints.map(p => p.pixel[0]); // AP
    const recordY = currentSlicePoints.map(p => dvSize - 1 - p.pixel[1]); // Y plot = 319 - DV
    const recordLabels = currentSlicePoints.map(p => p.id.toString());
    const recordHoverText = currentSlicePoints.map(p => 
        `<b>Point #${p.id}</b><br>${p.structure_acronym}<br>${p.structure_name}${p.note ? '<br>Note: ' + p.note : ''}`
    );
    
    traces.push({
        x: recordX,
        y: recordY,
        mode: 'markers+text',
        marker: {
            size: appearanceSettings.recordedPointSize,
            color: appearanceSettings.recordedPointColor,
            symbol: appearanceSettings.recordedPointSymbol,
            line: { width: 2, color: appearanceSettings.recordedPointColor }
        },
        text: recordLabels,
        textposition: 'top center',
        textfont: { size: 10, color: appearanceSettings.recordedPointColor, family: 'Arial Black' },
        hovertext: recordHoverText,
        hovertemplate: '%{hovertext}<extra></extra>',
        hoverlabel: {
            bgcolor: 'rgba(255,200,0,0.9)',
            bordercolor: 'white',
            font: { size: 12, color: 'black' }
        },
        name: 'Recorded Points'
    });

    const t = translations[currentLanguage];
    
    const xaxis = { 
        title: 'Anterior-Posterior (pixels)',
        scaleanchor: 'y',
        scaleratio: 1,
        constrain: 'domain',
        range: [0, apSize - 1]
    };
    
    const yaxis = { 
        title: 'Dorsal-Ventral (pixels)',
        constrain: 'domain',
        range: [0, dvSize - 1]
    };
    
    if (currentXRange) xaxis.range = currentXRange;
    if (currentYRange) yaxis.range = currentYRange;
    
    const layout = {
        title: `${t.sliceLabel || 'Sagittal Slice'} ${sliceData.index} (ML: ${sliceData.ccf_ml} μm | Bregma ML: ${sliceData.bregma.toFixed(2)} mm)`,
        xaxis: xaxis,
        yaxis: yaxis,
        hovermode: 'closest',
        plot_bgcolor: '#f8f9fa',
        paper_bgcolor: 'white',
        dragmode: 'pan',
        width: 900,
        height: 600
    };
    
    const config = {
        responsive: false,
        displayModeBar: true,
        modeBarButtonsToRemove: ['lasso2d', 'select2d', 'autoScale2d'],
        staticPlot: false,
        scrollZoom: false,
        doubleClick: 'reset'
    };
    
    Plotly.newPlot(plotDiv, traces, layout, config);
    
    plotDiv.on('plotly_click', handlePlotClick);
    plotDiv.on('plotly_relayout', handleRelayout);
    
    updateSliceInfo();
}

function handleRelayout(eventdata) {
    if (eventdata['xaxis.range[0]'] !== undefined) {
        currentXRange = [eventdata['xaxis.range[0]'], eventdata['xaxis.range[1]']];
        currentYRange = [eventdata['yaxis.range[0]'], eventdata['yaxis.range[1]']];
        
        const xZoom = templateShape[0] / (currentXRange[1] - currentXRange[0]);
        const yZoom = templateShape[1] / (currentYRange[1] - currentYRange[0]);
        zoomLevel = Math.min(xZoom, yZoom);
        updateZoomIndicator();
    }
    
    if (eventdata['xaxis.autorange'] === true) {
        currentXRange = null;
        currentYRange = null;
        zoomLevel = 1.0;
        updateZoomIndicator();
    }
}

plotDiv.addEventListener('wheel', function(e) {
    if (e.ctrlKey) {
        e.preventDefault();
        
        let xRange = currentXRange || [0, templateShape[0] - 1];
        let yRange = currentYRange || [0, templateShape[1] - 1];
        
        const rect = plotDiv.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        
        const xRatio = mouseX / rect.width;
        const yRatio = 1 - (mouseY / rect.height);
        
        const centerX = xRange[0] + (xRange[1] - xRange[0]) * xRatio;
        const centerY = yRange[0] + (yRange[1] - yRange[0]) * yRatio;
        
        const zoomFactor = e.deltaY < 0 ? 0.9 : 1.1;
        
        const xWidth = (xRange[1] - xRange[0]) * zoomFactor;
        const yHeight = (yRange[1] - yRange[0]) * zoomFactor;
        
        let newXRange = [
            centerX - xWidth * xRatio,
            centerX + xWidth * (1 - xRatio)
        ];
        
        let newYRange = [
            centerY - yHeight * yRatio,
            centerY + yHeight * (1 - yRatio)
        ];
        
        if (newXRange[0] < 0) {
            newXRange[1] -= newXRange[0];
            newXRange[0] = 0;
        }
        if (newXRange[1] > templateShape[0] - 1) {
            newXRange[0] -= (newXRange[1] - (templateShape[0] - 1));
            newXRange[1] = templateShape[0] - 1;
        }
        
        if (newYRange[0] < 0) {
            newYRange[1] -= newYRange[0];
            newYRange[0] = 0;
        }
        if (newYRange[1] > templateShape[1] - 1) {
            newYRange[0] -= (newYRange[1] - (templateShape[1] - 1));
            newYRange[1] = templateShape[1] - 1;
        }
        
        const minWidth = 20;
        if (newXRange[1] - newXRange[0] < minWidth) return;
        
        if (newXRange[1] - newXRange[0] > templateShape[0]) {
            newXRange = [0, templateShape[0] - 1];
            newYRange = [0, templateShape[1] - 1];
        }
        
        currentXRange = newXRange;
        currentYRange = newYRange;
        
        const xZoom = templateShape[0] / (currentXRange[1] - currentXRange[0]);
        const yZoom = templateShape[1] / (currentYRange[1] - currentYRange[0]);
        zoomLevel = Math.min(xZoom, yZoom);
        updateZoomIndicator();
        
        Plotly.relayout(plotDiv, {
            'xaxis.range': currentXRange,
            'yaxis.range': currentYRange
        });
    }
}, { passive: false });

function resetZoom() {
    currentXRange = null;
    currentYRange = null;
    zoomLevel = 1.0;
    updateZoomIndicator();
    
    Plotly.relayout(plotDiv, {
        'xaxis.range': [0, templateShape[0] - 1],
        'yaxis.range': [0, templateShape[1] - 1]
    });
}

function handlePlotClick(data) {
    const point = data.points[0];
    
    const apPixel = Math.round(point.x);
    const yPixelPlot = Math.round(point.y);
    const dvPixel = templateShape[1] - 1 - yPixelPlot;
    
    const sliceData = slicesData[currentSliceIdx];
    const mlSliceIdx = sliceData.index;
    
    if (apPixel >= 0 && apPixel < templateShape[0] &&
        dvPixel >= 0 && dvPixel < templateShape[1]) {
        
        const structureId = sliceData.annotation[apPixel][dvPixel];
        const structureInfo = structureTree[structureId] || {
            name: 'Unknown Region',
            acronym: 'N/A',
            id: structureId
        };
        
        const ccfAP = apPixel * resolution;
        const ccfDV = dvPixel * resolution;
        const ccfML = mlSliceIdx * resolution;
        
        // Bregma 转换:
        // AP: 5.4 - (ap_pixel * 0.025) mm
        // DV: dv_pixel * 0.025 mm
        // ML: (ml_slice_idx - 228) * 0.025 mm
        const bregmaAP = 5.4 - (apPixel * 0.025);
        const bregmaDV = dvPixel * 0.025;
        const bregmaML = (mlSliceIdx - 228) * 0.025;
        
        currentClick = {
            pixel: [apPixel, dvPixel, mlSliceIdx],
            ccf: [ccfAP, ccfDV, ccfML],
            bregma: [bregmaAP, bregmaDV, bregmaML],
            structure_name: structureInfo.name,
            structure_acronym: structureInfo.acronym,
            structure_id: structureId
        };
        
        let traceIndex = 1; // 基础交互层
        if (showContours) traceIndex++;
        if (searchHighlightedRegion !== null) traceIndex++;
        
        Plotly.restyle(plotDiv, {
            x: [[apPixel]],
            y: [[yPixelPlot]]
        }, [traceIndex]);
        
        document.getElementById('confirmBtn').disabled = false;
        
        displayClickInfo();
    }
}

function displayClickInfo() {
    if (!currentClick) return;
    
    const t = translations[currentLanguage];
    const info = `
        <strong>${t.pixelCoord || 'Pixel Coordinates (AP, DV, ML)'}:</strong> (${currentClick.pixel[0]}, ${currentClick.pixel[1]}, ${currentClick.pixel[2]})<br>
        <strong>${t.ccfCoord || 'CCF Coordinates (μm)'}:</strong><br>
        &nbsp;&nbsp;AP: ${currentClick.ccf[0]} μm<br>
        &nbsp;&nbsp;DV: ${currentClick.ccf[1]} μm<br>
        &nbsp;&nbsp;ML: ${currentClick.ccf[2]} μm<br>
        <strong>${t.bregmaCoord || 'Bregma Coordinates (mm)'}:</strong><br>
        &nbsp;&nbsp;AP: ${currentClick.bregma[0].toFixed(2)} mm<br>
        &nbsp;&nbsp;DV: ${currentClick.bregma[1].toFixed(2)} mm<br>
        &nbsp;&nbsp;ML: ${currentClick.bregma[2].toFixed(2)} mm<br>
        <strong>${t.region || 'Region'}:</strong><br>
        &nbsp;&nbsp;${currentClick.structure_name}<br>
        &nbsp;&nbsp;(${currentClick.structure_acronym})<br>
        <strong>${t.structureId || 'Structure ID'}:</strong> ${currentClick.structure_id}
    `;
    
    document.getElementById('infoContent').innerHTML = info;
}

function showNoteModal() {
    noteInput.value = '';
    charCount.textContent = '0';
    noteModal.style.display = 'block';
    noteInput.focus();
}

function hideNoteModal() {
    noteModal.style.display = 'none';
}

function confirmRecord() {
    if (!currentClick) return;
    showNoteModal();
}

function finalizeRecord() {
    if (!currentClick) return;
    
    const pointId = recordedPoints.length + 1;
    currentClick.id = pointId;
    currentClick.timestamp = new Date().toLocaleString(currentLanguage === 'zh' ? 'zh-CN' : 'en-US');
    currentClick.note = noteInput.value.trim();
    
    recordedPoints.push({...currentClick});
    
    hideNoteModal();
    updatePlot();
    updateTable();
    
    const t = translations[currentLanguage];
    const noteInfo = currentClick.note ? ` <span class="note-badge">${t.note || 'Note'}</span>` : '';
    document.getElementById('infoContent').innerHTML = 
        `✓ ${t.point || 'Point'} #${pointId} ${t.recorded || 'Recorded'}!${noteInfo}<br>Bregma ML ${currentClick.bregma[2].toFixed(2)} mm, AP ${currentClick.bregma[0].toFixed(2)} mm, ${currentClick.structure_acronym}`;
    
    currentClick = null;
    document.getElementById('confirmBtn').disabled = true;
}

function deletePoint(pointId) {
    const t = translations[currentLanguage];
    if (confirm(t.confirmDelete || 'Delete this point?')) {
        recordedPoints = recordedPoints.filter(p => p.id !== pointId);
        
        recordedPoints.forEach((p, index) => {
            p.id = index + 1;
        });
        
        updatePlot();
        updateTable();
    }
}

function editPointNote(pointId) {
    const point = recordedPoints.find(p => p.id === pointId);
    if (!point) return;
    
    editingPointId = pointId;
    editNoteInput.value = point.note || '';
    editCharCount.textContent = editNoteInput.value.length;
    editNoteModal.style.display = 'block';
    editNoteInput.focus();
}

function saveEditedNote() {
    if (editingPointId === null) return;
    
    const point = recordedPoints.find(p => p.id === editingPointId);
    if (point) {
        point.note = editNoteInput.value.trim();
        updateTable();
    }
    
    editNoteModal.style.display = 'none';
    editingPointId = null;
}

function clearAllRecords() {
    if (recordedPoints.length === 0) return;
    
    const t = translations[currentLanguage];
    if (confirm(t.confirmClear || 'Are you sure to clear all records?')) {
        recordedPoints = [];
        currentClick = null;
        document.getElementById('confirmBtn').disabled = true;
        updatePlot();
        updateTable();
        document.getElementById('infoContent').innerHTML = t.cleared || 'All records cleared';
    }
}

function exportCSV() {
    if (recordedPoints.length === 0) {
        alert(translations[currentLanguage].noData || 'No data to export');
        return;
    }
    
    let csv = 'ID,Slice_ML,Pixel_AP,Pixel_DV,Pixel_ML,Bregma_AP_mm,Bregma_DV_mm,Bregma_ML_mm,CCF_AP_um,CCF_DV_um,CCF_ML_um,Structure_Acronym,Structure_Name,Structure_ID,Note,Timestamp\n';
    
    recordedPoints.forEach(p => {
        csv += `${p.id},${p.pixel[2]},${p.pixel[0]},${p.pixel[1]},${p.pixel[2]},`;
        csv += `${p.bregma[0].toFixed(2)},${p.bregma[1].toFixed(2)},${p.bregma[2].toFixed(2)},`;
        csv += `${p.ccf[0]},${p.ccf[1]},${p.ccf[2]},`;
        csv += `"${p.structure_acronym}","${p.structure_name}",${p.structure_id},`;
        csv += `"${(p.note || '').replace(/"/g, '""')}","${p.timestamp}"\n`;
    });
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `brain_atlas_coordinates_sagittal_${new Date().getTime()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function exportJSON() {
    if (recordedPoints.length === 0) {
        alert(translations[currentLanguage].noData || 'No data to export');
        return;
    }
    
    const exportData = {
        version: '1.0',
        plane: 'sagittal',
        exportDate: new Date().toISOString(),
        resolution: resolution,
        points: recordedPoints,
        appearanceSettings: appearanceSettings
    };
    
    const json = JSON.stringify(exportData, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `brain_atlas_data_sagittal_${new Date().getTime()}.json`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function showImportModal() {
    importModal.style.display = 'block';
}

function hideImportModal() {
    importModal.style.display = 'none';
    document.getElementById('jsonFileInput').value = '';
}

function importJSON() {
    const fileInput = document.getElementById('jsonFileInput');
    const file = fileInput.files[0];
    
    if (!file) {
        alert('Please select a file');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const importData = JSON.parse(e.target.result);
            
            if (importData.points && Array.isArray(importData.points)) {
                recordedPoints = importData.points;
                
                if (importData.appearanceSettings) {
                    appearanceSettings = { ...appearanceSettings, ...importData.appearanceSettings };
                }
                
                updatePlot();
                updateTable();
                hideImportModal();
                
                const t = translations[currentLanguage];
                alert(`${t.importSuccess || 'Successfully imported'} ${recordedPoints.length} ${t.points || 'points'}`);
            } else {
                alert(translations[currentLanguage].importError || 'Import failed: Invalid file format');
            }
        } catch (error) {
            alert((translations[currentLanguage].importError || 'Import failed') + ': ' + error.message);
        }
    };
    reader.readAsText(file);
}

function showSettingsModal() {
    document.getElementById('currentClickColor').value = appearanceSettings.currentClickColor;
    document.getElementById('recordedPointColor').value = appearanceSettings.recordedPointColor;
    document.getElementById('contourColor').value = appearanceSettings.contourColor;
    document.getElementById('currentClickSymbol').value = appearanceSettings.currentClickSymbol;
    document.getElementById('recordedPointSymbol').value = appearanceSettings.recordedPointSymbol;
    document.getElementById('currentClickSize').value = appearanceSettings.currentClickSize;
    document.getElementById('recordedPointSize').value = appearanceSettings.recordedPointSize;
    document.getElementById('contourWidth').value = appearanceSettings.contourWidth;
    
    settingsModal.style.display = 'block';
}

function hideSettingsModal() {
    settingsModal.style.display = 'none';
}

function applySettings() {
    appearanceSettings.currentClickColor = document.getElementById('currentClickColor').value;
    appearanceSettings.recordedPointColor = document.getElementById('recordedPointColor').value;
    appearanceSettings.contourColor = document.getElementById('contourColor').value;
    appearanceSettings.currentClickSymbol = document.getElementById('currentClickSymbol').value;
    appearanceSettings.recordedPointSymbol = document.getElementById('recordedPointSymbol').value;
    appearanceSettings.currentClickSize = parseInt(document.getElementById('currentClickSize').value);
    appearanceSettings.recordedPointSize = parseInt(document.getElementById('recordedPointSize').value);
    appearanceSettings.contourWidth = parseFloat(document.getElementById('contourWidth').value);
    
    hideSettingsModal();
    updatePlot();
}

function showExportImageModal() {
    exportImageModal.style.display = 'block';
}

function hideExportImageModal() {
    exportImageModal.style.display = 'none';
}

function getRecordedSliceExportTargets() {
    return [...new Set(recordedPoints.map(p => p.pixel[2]))]
        .sort((a, b) => a - b)
        .map(sliceNumber => {
            const sliceIdx = slicesData.findIndex(sliceData => sliceData.index === sliceNumber);
            if (sliceIdx === -1) {
                return null;
            }

            return { sliceIdx, sliceNumber };
        })
        .filter(target => target !== null);
}

function getRecordedPointsForSlice(sliceIdx) {
    const sliceData = slicesData[sliceIdx];
    if (!sliceData) {
        return [];
    }

    return recordedPoints.filter(p => p.pixel[2] === sliceData.index);
}

function exportImage() {
    const currentSliceOnly = document.getElementById('exportCurrentSliceOnly').checked;
    
    hideExportImageModal();
    
    if (currentSliceOnly) {
        exportSingleSliceImage(currentSliceIdx);
    } else {
        exportAllSlicesImages();
    }
}

function exportSingleSliceImage(sliceIdx) {
    const sliceData = slicesData[sliceIdx];
    if (!sliceData) {
        return;
    }
    const sliceNumber = sliceData.index;
    
    Plotly.toImage(plotDiv, {
        format: 'png',
        width: 900,
        height: 600
    }).then(function(dataUrl) {
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = `brain_atlas_sagittal_slice_${sliceNumber}_${new Date().getTime()}.png`;
        link.click();
    });
}

function exportAllSlicesImages() {
    const exportTargets = getRecordedSliceExportTargets();
    
    if (exportTargets.length === 0) {
        alert('No slices with recorded points');
        return;
    }

    const originalSliceIdx = currentSliceIdx;
    
    let exportCount = 0;
    const finalizeExport = () => {
        exportCount++;
        if (exportCount === exportTargets.length) {
            currentSliceIdx = originalSliceIdx;
            updatePlot();
        }
    };

    exportTargets.forEach(({ sliceIdx, sliceNumber }, index) => {
        setTimeout(() => {
            currentSliceIdx = sliceIdx;
            updatePlot();
            
            setTimeout(() => {
                Plotly.toImage(plotDiv, {
                    format: 'png',
                    width: 900,
                    height: 600
                }).then(function(dataUrl) {
                    const link = document.createElement('a');
                    link.href = dataUrl;
                    link.download = `brain_atlas_sagittal_slice_${sliceNumber}_${new Date().getTime()}.png`;
                    link.click();
                    finalizeExport();
                }).catch(() => {
                    finalizeExport();
                });
            }, 500);
        }, index * 1000);
    });
}

function showExportSvgModal() {
    exportSvgModal.style.display = 'block';
}

function hideExportSvgModal() {
    exportSvgModal.style.display = 'none';
}

function exportSvg() {
    const currentSliceOnly = document.getElementById('svgCurrentSliceOnly').checked;
    const includePoints = document.getElementById('svgIncludePoints').checked;
    const strokeWidth = parseFloat(document.getElementById('svgStrokeWidth').value);
    
    hideExportSvgModal();
    
    if (currentSliceOnly) {
        exportSingleSliceSvg(currentSliceIdx, includePoints, strokeWidth);
    } else {
        exportMultipleSlicesSvg(includePoints, strokeWidth);
    }
}

function exportSingleSliceSvg(sliceIdx, includePoints, strokeWidth) {
    const sliceData = slicesData[sliceIdx];
    if (!sliceData) {
        return;
    }
    const sliceNumber = sliceData.index;
    const width = templateShape[0]; // AP = 528
    const height = templateShape[1]; // DV = 320
    
    let svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" 
     width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <title>Brain Atlas Sagittal Slice ${sliceNumber} - Bregma ML ${sliceData.bregma.toFixed(2)}mm</title>
    <desc>Allen Brain Atlas Sagittal Section - Slice ${sliceNumber}</desc>

    <rect width="${width}" height="${height}" fill="#f8f9fa"/>
    
`;

    // 添加轮廓线
    svgContent += `    <g id="contours" stroke="${appearanceSettings.contourColor}" 
       stroke-width="${strokeWidth}" fill="none" stroke-linecap="round" stroke-linejoin="round">\n`;
    
    let pathData = '';
    for (let i = 0; i < sliceData.contours_x.length; i++) {
        const x = sliceData.contours_x[i];
        const y = sliceData.contours_y[i];
        
        if (x === null || y === null) {
            if (pathData) {
                svgContent += `        <path d="${pathData}"/>\n`;
                pathData = '';
            }
        } else {
            if (pathData === '') {
                pathData = `M ${x.toFixed(2)} ${y.toFixed(2)}`;
            } else {
                pathData += ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
            }
        }
    }
    if (pathData) {
        svgContent += `        <path d="${pathData}"/>\n`;
    }
    
    svgContent += `    </g>\n\n`;
    
    // 添加记录的点
    if (includePoints) {
        const currentSlicePoints = getRecordedPointsForSlice(sliceIdx);
        if (currentSlicePoints.length > 0) {
            svgContent += `    <g id="recorded-points">\n`;
            currentSlicePoints.forEach(p => {
                const x = p.pixel[0]; // AP
                const y = templateShape[1] - 1 - p.pixel[1]; // Y plot
                svgContent += `        <circle cx="${x}" cy="${y}" r="${appearanceSettings.recordedPointSize / 2}" 
           fill="${appearanceSettings.recordedPointColor}" stroke="white" stroke-width="1">
            <title>Point #${p.id}: ${p.structure_acronym}${p.note ? ' - ' + p.note : ''}</title>
        </circle>\n`;
                svgContent += `        <text x="${x}" y="${y - 8}" font-size="10" font-weight="bold" 
           fill="${appearanceSettings.recordedPointColor}" text-anchor="middle">${p.id}</text>\n`;
            });
            svgContent += `    </g>\n\n`;
        }
    }
    
    svgContent += `</svg>`;
    
    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `brain_atlas_sagittal_contours_slice_${sliceNumber}_${new Date().getTime()}.svg`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function exportMultipleSlicesSvg(includePoints, strokeWidth) {
    const exportTargets = getRecordedSliceExportTargets();
    
    if (exportTargets.length === 0) {
        alert('No slices with recorded points');
        return;
    }
    
    exportTargets.forEach(({ sliceIdx }, index) => {
        setTimeout(() => {
            exportSingleSliceSvg(sliceIdx, includePoints, strokeWidth);
        }, index * 500);
    });
}

function updateTable() {
    const tbody = document.getElementById('recordTableBody');
    
    if (recordedPoints.length === 0) {
        const t = translations[currentLanguage];
        tbody.innerHTML = `<tr><td colspan="10" style="text-align: center; color: #999;" id="noRecordText">${t.noRecordText || 'No records'}</td></tr>`;
        return;
    }
    
    const t = translations[currentLanguage];
    tbody.innerHTML = recordedPoints.map(p => `
        <tr>
            <td>${p.id}</td>
            <td>${p.pixel[2]}</td>
            <td>${p.bregma[0].toFixed(2)}</td>
            <td>${p.bregma[1].toFixed(2)}</td>
            <td>${p.bregma[2].toFixed(2)}</td>
            <td>${p.structure_acronym}</td>
            <td>${p.structure_name}</td>
            <td class="note-cell" title="${p.note || ''}">${p.note || '-'}</td>
            <td>${p.timestamp}</td>
            <td>
                <div class="action-cell">
                    <button class="action-btn edit-btn" onclick="editPointNote(${p.id})">${t.edit || 'Edit'}</button>
                    <button class="action-btn delete-btn" onclick="deletePoint(${p.id})">${t.delete || 'Delete'}</button>
                </div>
            </td>
        </tr>
    `).join('');
}

function updateSliceInfo() {
    const sliceData = slicesData[currentSliceIdx];
    document.getElementById('sliceInfo').innerHTML = 
        `Slice ${sliceData.index} / ${slicesData[slicesData.length-1].index} | ML: ${sliceData.ccf_ml} μm | Bregma ML: ${sliceData.bregma.toFixed(2)} mm`;
}

function updatePlot() {
    createPlot();
}

// ========== 事件监听器 ==========
document.getElementById('languageSelect').addEventListener('change', (e) => {
    updateLanguage(e.target.value);
});

document.getElementById('searchBtn').addEventListener('click', searchBrainRegion);
document.getElementById('clearSearchBtn').addEventListener('click', clearSearch);
document.getElementById('searchInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        searchBrainRegion();
    }
});

document.getElementById('contourToggle').addEventListener('change', (e) => {
    showContours = e.target.checked;
    updatePlot();
});

document.getElementById('confirmBtn').addEventListener('click', confirmRecord);
document.getElementById('clearBtn').addEventListener('click', clearAllRecords);
document.getElementById('exportBtn').addEventListener('click', exportCSV);
document.getElementById('exportJsonBtn').addEventListener('click', exportJSON);
document.getElementById('importJsonBtn').addEventListener('click', showImportModal);
document.getElementById('resetZoomBtn').addEventListener('click', resetZoom);
document.getElementById('settingsBtn').addEventListener('click', showSettingsModal);
document.getElementById('exportImageBtn').addEventListener('click', showExportImageModal);
document.getElementById('exportSvgBtn').addEventListener('click', showExportSvgModal);

document.getElementById('sliceSlider').addEventListener('input', (e) => {
    currentSliceIdx = parseInt(e.target.value);
    currentClick = null;
    document.getElementById('confirmBtn').disabled = true;
    updatePlot();
});

document.getElementById('modalConfirmBtn').addEventListener('click', finalizeRecord);
document.getElementById('modalCancelBtn').addEventListener('click', () => {
    hideNoteModal();
    currentClick = null;
    document.getElementById('confirmBtn').disabled = true;
    
    let traceIndex = 1;
    if (showContours) traceIndex++;
    if (searchHighlightedRegion !== null) traceIndex++;

    Plotly.restyle(plotDiv, {
        x: [[]],
        y: [[]]
    }, [traceIndex]);
});

document.getElementById('editModalConfirmBtn').addEventListener('click', saveEditedNote);
document.getElementById('editModalCancelBtn').addEventListener('click', () => {
    editNoteModal.style.display = 'none';
    editingPointId = null;
});

document.getElementById('importModalConfirmBtn').addEventListener('click', importJSON);
document.getElementById('importModalCancelBtn').addEventListener('click', hideImportModal);

document.getElementById('settingsModalConfirmBtn').addEventListener('click', applySettings);
document.getElementById('settingsModalCancelBtn').addEventListener('click', hideSettingsModal);

document.getElementById('exportImageModalConfirmBtn').addEventListener('click', exportImage);
document.getElementById('exportImageModalCancelBtn').addEventListener('click', hideExportImageModal);

document.getElementById('exportSvgModalConfirmBtn').addEventListener('click', exportSvg);
document.getElementById('exportSvgModalCancelBtn').addEventListener('click', hideExportSvgModal);

window.addEventListener('click', (e) => {
    if (e.target === noteModal) hideNoteModal();
    if (e.target === editNoteModal) {
        editNoteModal.style.display = 'none';
        editingPointId = null;
    }
    if (e.target === importModal) hideImportModal();
    if (e.target === settingsModal) hideSettingsModal();
    if (e.target === exportImageModal) hideExportImageModal();
    if (e.target === exportSvgModal) hideExportSvgModal();
});

noteInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.ctrlKey) {
        finalizeRecord();
    } else if (e.key === 'Escape') {
        document.getElementById('modalCancelBtn').click();
    }
});

editNoteInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.ctrlKey) {
        saveEditedNote();
    } else if (e.key === 'Escape') {
        document.getElementById('editModalCancelBtn').click();
    }
});

document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return;
    
    const slider = document.getElementById('sliceSlider');
    
    if (e.key === 'Enter' && e.ctrlKey) {
        e.preventDefault();
        const confirmBtn = document.getElementById('confirmBtn');
        if (!confirmBtn.disabled) {
            confirmRecord();
        }
        return;
    }
    
    if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (currentSliceIdx > 0) {
            currentSliceIdx--;
            slider.value = currentSliceIdx;
            currentClick = null;
            document.getElementById('confirmBtn').disabled = true;
            updatePlot();
        }
    } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (currentSliceIdx < slicesData.length - 1) {
            currentSliceIdx++;
            slider.value = currentSliceIdx;
            currentClick = null;
            document.getElementById('confirmBtn').disabled = true;
            updatePlot();
        }
    }
});

// 初始化
updateLanguage('en');
createPlot();
updateTable();