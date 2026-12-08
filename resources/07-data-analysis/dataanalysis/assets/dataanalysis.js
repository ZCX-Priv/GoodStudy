// 案例管理相关变量
let currentActiveCase = 'case1';
let currentActiveCollection = 'economic_crimes';

/* ---------- 图标：案例数据里的 emoji → lucide ----------
   案例数据（cases-data.js）原样保留，图标字段仍是 emoji，
   渲染时统一换成 kit 的 data-lucide 占位，再由 CoursewareKit 画成 SVG。
   动态插入的图标必须手动触发渲染：kit 只在首屏跑一次。 */
var EMOJI_ICONS = {
    '\u{1F504}': 'RefreshCw',  /* 数据基本操作练习集 */
    '\u{1F4B0}': 'Wallet',  /* 经济犯罪案例集 */
    '\u{1F3E2}': 'Factory',  /* 企业调查案例集 */
    '\u{1F30D}': 'Globe',  /* 国际犯罪案例集 */
    '\u{1F3AF}': 'Target',  /* 综合案例集 */
    '\u{1F310}': 'Network',  /* 网站信息 */
    '\u{1F465}': 'Users',  /* 受害者档案 */
    '\u{1F3AD}': 'Ghost',  /* 运营人员 */
    '\u{1F454}': 'User',  /* 员工档案 */
    '\u{1F3ED}': 'Factory',  /* 工厂 */
    '\u{1F4CB}': 'List',  /* 清单/合同 */
    '\u{1F4B3}': 'Wallet',  /* 资金转移 */
    '\u{1F91D}': 'Link',  /* 协作 */
    '\u{1F50D}': 'Search',  /* 查找 */
    '\u{1F6A2}': 'Box',  /* 船只 */
    '\u{1F6C3}': 'ShieldAlert',  /* 海关 */
    '\u{1F4E6}': 'Package',  /* 包裹 */
    '\u{1F4CD}': 'Target',  /* 位置 */
    '\u{1F6A8}': 'Siren',  /* 警报 */
    '\u{1F9A0}': 'Bug',  /* 病毒 */
    '\u{1F4CA}': 'Activity',  /* 数据 */
    '\u{1F4BB}': 'Laptop',  /* 电脑 */
    '\u{1F52C}': 'FlaskConical',  /* 实验室 */
    '\u{1F3E5}': 'Shield',  /* 医院 */
    '\u{1F912}': 'Activity',  /* 病人 */
    '\u{1F4E4}': 'Package',  /* 输出 */
    '\u{1F4C8}': 'Activity',  /* 增长 */
    '\u{1F517}': 'Link',  /* 关联 */
    '\u{1F522}': 'Hash',  /* 编号 */
    '\u{1F5FA}\u{FE0F}': 'Radar',
    '\u{1F5FA}': 'Radar',
    '\u{1F468}\u{200D}\u{2695}\u{FE0F}': 'Users',
    '\u{1F578}\u{FE0F}': 'Network',
    '\u{1F578}': 'Network',
    '\u{1F3F7}\u{FE0F}': 'Tag',
    '\u{1F3F7}': 'Tag',
    '\u{23F0}': 'Clock'
};

function iconMarkup(emoji, size) {
    var name = EMOJI_ICONS[String(emoji || '').trim()] || 'CircleX';
    return '<i class="cw-icon" data-lucide="' + name + '" data-lucide-size="' + (size || 16) + '"></i>';
}

function lucideIcon(name, size) {
    return '<i class="cw-icon" data-lucide="' + name + '" data-lucide-size="' + (size || 16) + '"></i>';
}

function refreshIcons() {
    if (window.CoursewareKit && window.CoursewareKit.renderIcons) {
        window.CoursewareKit.renderIcons();
    }
}

// 模拟数据 - 初始化为空，将从cases-data.js动态加载
const mockData = {
    suspects: [],
    transactions: [],
    communications: [],
    accounts: []
};

// 设置为全局变量，以便cases-data.js中的switchCase函数可以访问
window.mockData = mockData;

let currentTable = 'suspects';
let currentData = [];
let filteredData = [];
let sortColumn = '';
let sortDirection = 'asc';

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    // 延迟初始化，确保cases-data.js完全加载
    setTimeout(function() {
        initializeSystem();
    }, 100);
});

// 系统初始化函数
function initializeSystem() {
    console.log('开始初始化系统...');
    
    // 检查cases-data.js是否加载
    if (typeof window.getCaseData !== 'function') {
        console.error('cases-data.js 未加载，延迟重试...');
        setTimeout(initializeSystem, 200);
        return;
    }
    
    console.log('[OK] cases-data.js 加载成功');
    
    // 检查是否有保存的案例选择
    const selectedCase = localStorage.getItem('selectedCase');
    if (selectedCase && window.getCaseData(selectedCase)) {
        console.log(`恢复保存的案例: ${selectedCase}`);
        currentActiveCase = selectedCase;
        
        // 找到案例所属的集合
        const collections = getCaseCollectionsByCase(selectedCase);
        if (collections.length > 0) {
            currentActiveCollection = collections[0].id;
        }
    }
    
    // 加载案例数据到mockData
    const caseData = switchCase(currentActiveCase);
    console.log(`[OK] 加载案例数据: ${caseData.title}`);
    console.log(`[OK] 数据统计: 嫌疑人${mockData.suspects.length}, 交易${mockData.transactions.length}, 通讯${mockData.communications.length}, 账户${mockData.accounts.length}`);
    
    // 初始化界面
    initializeCaseCollections();
    initializeDataSources();
    setupEventListeners();
    
    console.log('[OK] 系统初始化完成');
}

// 初始化数据源按钮
function initializeDataSources() {
    const caseData = getCaseData(currentActiveCase);
    if (!caseData || !caseData.dataSources) {
        console.error('案例数据或数据源信息不存在');
        return;
    }
    
    renderDataSources();
    
    // 加载第一个可用的数据表
    if (caseData.dataSources.length > 0) {
        const firstDataSource = caseData.dataSources[0].name;
        loadTable(firstDataSource);
    }
}

// 渲染数据源按钮
function renderDataSources() {
    const dataSourcesContainer = document.getElementById('dataSources');
    if (!dataSourcesContainer) {
        console.error('数据源容器不存在');
        return;
    }
    
    const caseData = getCaseData(currentActiveCase);
    if (!caseData || !caseData.dataSources) {
        dataSourcesContainer.innerHTML = '<p>无数据源信息</p>';
        return;
    }
    
    // 生成数据源按钮
    const buttonsHTML = caseData.dataSources.map((source, index) => {
        const isActive = index === 0 ? 'active' : '';
        return `
            <button class="source-btn ${isActive}" data-table="${source.name}">
                <span class="source-icon">${iconMarkup(source.icon, 16)}</span>
                <span class="source-label">${source.label}</span>
            </button>
        `;
    }).join('');
    
    dataSourcesContainer.innerHTML = buttonsHTML;
    refreshIcons();
    
    // 重新绑定事件监听器
    setupDataSourceEvents();
    
    console.log(`[OK] 渲染了 ${caseData.dataSources.length} 个数据源按钮`);
}

// 设置数据源按钮事件
function setupDataSourceEvents() {
    document.querySelectorAll('.source-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            // 移除所有按钮的active类
            document.querySelectorAll('.source-btn').forEach(b => b.classList.remove('active'));
            // 添加当前按钮的active类
            this.classList.add('active');
            // 加载对应的数据表
            loadTable(this.dataset.table);
        });
    });
}

function setupEventListeners() {
    // 数据源切换事件由setupDataSourceEvents()函数处理

    // 搜索功能
    document.getElementById('searchBtn').addEventListener('click', performSearch);
    document.getElementById('searchInput').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') performSearch();
    });

    // 筛选功能
    document.getElementById('applyFilterBtn').addEventListener('click', applyFilter);
    
    // 分析工具
    document.getElementById('correlationBtn').addEventListener('click', openCorrelationTool);
    document.getElementById('timelineBtn').addEventListener('click', openTimelineTool);
    document.getElementById('networkBtn').addEventListener('click', openNetworkTool);
    document.getElementById('pivotBtn').addEventListener('click', openPivotTool);
    document.getElementById('workflowBtn').addEventListener('click', openWorkflowDesigner);
    document.getElementById('clearFiltersBtn').addEventListener('click', clearFilters);
    
    // 模态框事件
    setupModalEvents();
}

function loadTable(tableName) {
    currentTable = tableName;
    currentData = mockData[tableName];
    filteredData = [...currentData];
    
    renderTable();
    updateColumnFilter();
}

function renderTable() {
    const table = document.getElementById('dataTable');
    const header = document.getElementById('tableHeader');
    const body = document.getElementById('tableBody');
    
    // 清空表格
    header.innerHTML = '';
    body.innerHTML = '';
    
    if (filteredData.length === 0) return;
    
    // 创建表头
    const headerRow = document.createElement('tr');
    Object.keys(filteredData[0]).forEach(key => {
        const th = document.createElement('th');
        th.textContent = getColumnDisplayName(key);
        th.classList.add('sortable');
        th.dataset.column = key;
        th.addEventListener('click', () => sortTable(key));
        
        if (sortColumn === key) {
            th.classList.add(sortDirection === 'asc' ? 'sort-asc' : 'sort-desc');
        }
        
        headerRow.appendChild(th);
    });
    header.appendChild(headerRow);
    
    // 创建表格内容
    filteredData.forEach(row => {
        const tr = document.createElement('tr');
        Object.values(row).forEach(value => {
            const td = document.createElement('td');
            td.textContent = value;
            tr.appendChild(td);
        });
        
        // 添加点击事件用于高亮
        tr.addEventListener('click', function() {
            document.querySelectorAll('tr').forEach(r => r.classList.remove('highlighted'));
            this.classList.add('highlighted');
        });
        
        body.appendChild(tr);
    });
}

function getColumnDisplayName(key) {
    const displayNames = {
        id: 'ID',
        name: '姓名',
        age: '年龄',
        nationality: '国籍',
        location: '位置',
        role: '角色',
        risk_level: '风险等级',
        last_activity: '最后活动',
        phone: '手机号码',
        from_account: '转出账户',
        to_account: '转入账户',
        amount: '金额',
        currency: '货币',
        date: '日期',
        type: '类型',
        status: '状态',
        suspect_id: '嫌疑人ID',
        from_number: '发起号码',
        to_number: '接收号码',
        duration: '通话时长',
        account_id: '账户ID',
        owner: '账户所有人',
        bank: '银行',
        country: '国家',
        balance: '余额'
    };
    return displayNames[key] || key;
}

function getTableDisplayName(tableName) {
    const displayNames = {
        suspects: '嫌疑人信息',
        transactions: '交易记录',
        communications: '通讯记录',
        accounts: '账户信息'
    };
    return displayNames[tableName] || tableName;
}

function sortTable(column) {
    if (sortColumn === column) {
        sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
        sortColumn = column;
        sortDirection = 'asc';
    }
    
    filteredData.sort((a, b) => {
        let aVal = a[column];
        let bVal = b[column];
        
        // 处理数字类型
        if (!isNaN(aVal) && !isNaN(bVal)) {
            aVal = parseFloat(aVal);
            bVal = parseFloat(bVal);
        }
        
        if (sortDirection === 'asc') {
            return aVal > bVal ? 1 : -1;
        } else {
            return aVal < bVal ? 1 : -1;
        }
    });
    
    renderTable();
}

function updateColumnFilter() {
    const select = document.getElementById('columnFilter');
    select.innerHTML = '<option value="">选择列筛选</option>';
    
    if (currentData.length > 0) {
        Object.keys(currentData[0]).forEach(key => {
            const option = document.createElement('option');
            option.value = key;
            option.textContent = getColumnDisplayName(key);
            select.appendChild(option);
        });
    }
}

function performSearch() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    
    if (!searchTerm) {
        filteredData = [...currentData];
    } else {
        filteredData = currentData.filter(row => {
            return Object.values(row).some(value => 
                value.toString().toLowerCase().includes(searchTerm)
            );
        });
    }
    
    renderTable();
}

function applyFilter() {
    const column = document.getElementById('columnFilter').value;
    const filterValue = document.getElementById('filterValue').value.toLowerCase();
    
    if (!column || !filterValue) {
        alert('请选择列和输入筛选值');
        return;
    }
    
    filteredData = currentData.filter(row => {
        return row[column].toString().toLowerCase().includes(filterValue);
    });
    
    renderTable();
}

function clearFilters() {
    document.getElementById('searchInput').value = '';
    document.getElementById('columnFilter').value = '';
    document.getElementById('filterValue').value = '';
    filteredData = [...currentData];
    renderTable();
}

// 分析工具函数
function openCorrelationTool() {
    document.getElementById('correlationModal').style.display = 'block';
    refreshTableOptions('primaryTable');
    refreshTableOptions('secondaryTable');
    populateFieldOptions('primaryTable', 'primaryField');
    populateFieldOptions('secondaryTable', 'secondaryField');
}

function openTimelineTool() {
    document.getElementById('timelineModal').style.display = 'block';
    refreshTableOptions('timelineTable');
    populateTimelineFields();
}

function openNetworkTool() {
    document.getElementById('networkModal').style.display = 'block';
    refreshTableOptions('nodeTable');
    refreshTableOptions('edgeTable');
    populateNetworkFields();
}

function openPivotTool() {
    document.getElementById('pivotModal').style.display = 'block';
    refreshTableOptions('pivotTable');
    populatePivotFields();
}

function setupModalEvents() {
    // 关闭模态框
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', function() {
            this.closest('.modal').style.display = 'none';
        });
    });
    
    // 点击模态框外部关闭
    window.addEventListener('click', function(event) {
        if (event.target.classList.contains('modal')) {
            event.target.style.display = 'none';
        }
    });
    
    // 表格变化时更新字段选项
    document.getElementById('primaryTable').addEventListener('change', function() {
        populateFieldOptions('primaryTable', 'primaryField');
    });
    
    document.getElementById('secondaryTable').addEventListener('change', function() {
        populateFieldOptions('secondaryTable', 'secondaryField');
    });
    
    document.getElementById('timelineTable').addEventListener('change', populateTimelineFields);
    document.getElementById('nodeTable').addEventListener('change', populateNetworkFields);
    document.getElementById('edgeTable').addEventListener('change', populateNetworkFields);
    document.getElementById('pivotTable').addEventListener('change', populatePivotFields);
    
    // 执行分析
    document.getElementById('executeCorrelation').addEventListener('click', executeCorrelationAnalysis);
    document.getElementById('executeTimeline').addEventListener('click', executeTimelineAnalysis);
    document.getElementById('executeNetwork').addEventListener('click', executeNetworkAnalysis);
    document.getElementById('executePivot').addEventListener('click', executePivotAnalysis);
    
    // 工作流相关事件在 openWorkflowDesigner 中初始化
}

/* 分析工具的「数据表」下拉：原页写死了 suspects / transactions 等表名，
   但案例数据里的表是 websites / victims / employees…，导致字段下拉永远是空的。
   这里改为按当前案例的数据源重建选项，名称仍用脚本原有的 getTableDisplayName。 */
function refreshTableOptions(selectId) {
    var select = document.getElementById(selectId);
    if (!select) return;
    var caseData = getCaseData(currentActiveCase) || {};
    var list = caseData.dataSources || [];
    if (!list.length) return;
    var prev = select.value;
    var keep = false;
    select.innerHTML = '';
    list.forEach(function (src) {
        if (mockData[src.name] === undefined) return;
        var opt = document.createElement('option');
        opt.value = src.name;
        opt.textContent = src.label || getTableDisplayName(src.name);
        select.appendChild(opt);
        if (src.name === prev) keep = true;
    });
    if (keep) select.value = prev;
}

function populateFieldOptions(tableSelectId, fieldSelectId) {
    const tableSelect = document.getElementById(tableSelectId);
    const fieldSelect = document.getElementById(fieldSelectId);
    const tableName = tableSelect.value;
    
    fieldSelect.innerHTML = '<option value="">选择字段</option>';
    
    if (tableName && mockData[tableName] && mockData[tableName].length > 0) {
        Object.keys(mockData[tableName][0]).forEach(key => {
            const option = document.createElement('option');
            option.value = key;
            option.textContent = getColumnDisplayName(key);
            fieldSelect.appendChild(option);
        });
    }
}

function populateTimelineFields() {
    const tableSelect = document.getElementById('timelineTable');
    const timeField = document.getElementById('timeField');
    const groupField = document.getElementById('groupField');
    const tableName = tableSelect.value;
    
    timeField.innerHTML = '<option value="">选择时间字段</option>';
    groupField.innerHTML = '<option value="">选择分组字段</option>';
    
    if (tableName && mockData[tableName] && mockData[tableName].length > 0) {
        Object.keys(mockData[tableName][0]).forEach(key => {
            const timeOption = document.createElement('option');
            timeOption.value = key;
            timeOption.textContent = getColumnDisplayName(key);
            timeField.appendChild(timeOption);
            
            const groupOption = document.createElement('option');
            groupOption.value = key;
            groupOption.textContent = getColumnDisplayName(key);
            groupField.appendChild(groupOption);
        });
    }
}

function populateNetworkFields() {
    const nodeTable = document.getElementById('nodeTable').value;
    const edgeTable = document.getElementById('edgeTable').value;
    
    // 填充节点字段
    const nodeIdField = document.getElementById('nodeIdField');
    const nodeLabelField = document.getElementById('nodeLabelField');
    
    nodeIdField.innerHTML = '<option value="">选择节点ID字段</option>';
    nodeLabelField.innerHTML = '<option value="">选择节点标签字段</option>';
    
    if (nodeTable && mockData[nodeTable] && mockData[nodeTable].length > 0) {
        Object.keys(mockData[nodeTable][0]).forEach(key => {
            const idOption = document.createElement('option');
            idOption.value = key;
            idOption.textContent = getColumnDisplayName(key);
            nodeIdField.appendChild(idOption);
            
            const labelOption = document.createElement('option');
            labelOption.value = key;
            labelOption.textContent = getColumnDisplayName(key);
            nodeLabelField.appendChild(labelOption);
        });
    }
    
    // 填充边字段
    const edgeFromField = document.getElementById('edgeFromField');
    const edgeToField = document.getElementById('edgeToField');
    
    edgeFromField.innerHTML = '<option value="">选择起点字段</option>';
    edgeToField.innerHTML = '<option value="">选择终点字段</option>';
    
    if (edgeTable && mockData[edgeTable] && mockData[edgeTable].length > 0) {
        Object.keys(mockData[edgeTable][0]).forEach(key => {
            const fromOption = document.createElement('option');
            fromOption.value = key;
            fromOption.textContent = getColumnDisplayName(key);
            edgeFromField.appendChild(fromOption);
            
            const toOption = document.createElement('option');
            toOption.value = key;
            toOption.textContent = getColumnDisplayName(key);
            edgeToField.appendChild(toOption);
        });
    }
}

function populatePivotFields() {
    const tableSelect = document.getElementById('pivotTable');
    const rowField = document.getElementById('pivotRowField');
    const colField = document.getElementById('pivotColField');
    const valueField = document.getElementById('pivotValueField');
    const tableName = tableSelect.value;
    
    [rowField, colField, valueField].forEach(field => {
        field.innerHTML = '<option value="">选择字段</option>';
    });
    
    if (tableName && mockData[tableName] && mockData[tableName].length > 0) {
        Object.keys(mockData[tableName][0]).forEach(key => {
            [rowField, colField, valueField].forEach(field => {
                const option = document.createElement('option');
                option.value = key;
                option.textContent = getColumnDisplayName(key);
                field.appendChild(option);
            });
        });
    }
}

function executeCorrelationAnalysis() {
    const primaryTable = document.getElementById('primaryTable').value;
    const primaryField = document.getElementById('primaryField').value;
    const secondaryTable = document.getElementById('secondaryTable').value;
    const secondaryField = document.getElementById('secondaryField').value;
    
    if (!primaryTable || !primaryField || !secondaryTable || !secondaryField) {
        alert('请选择所有必需的字段');
        return;
    }
    
    const results = document.getElementById('correlationResults');
    results.innerHTML = '<h4>关联分析结果</h4>';
    
    const primaryData = mockData[primaryTable];
    const secondaryData = mockData[secondaryTable];
    
    const matches = [];
    
    primaryData.forEach(primaryRow => {
        secondaryData.forEach(secondaryRow => {
            if (primaryRow[primaryField] === secondaryRow[secondaryField]) {
                matches.push({
                    primary: primaryRow,
                    secondary: secondaryRow,
                    matchValue: primaryRow[primaryField]
                });
            }
        });
    });
    
    if (matches.length === 0) {
        results.innerHTML += '<p>未找到匹配的关联记录</p>';
        return;
    }
    
    // 创建关联结果表格
    const table = document.createElement('table');
    table.className = 'correlation-table';
    
    // 获取所有字段
    const primaryFields = Object.keys(primaryData[0]);
    const secondaryFields = Object.keys(secondaryData[0]);
    
    // 创建表头
    const headerRow = document.createElement('tr');
    
    // 关联值列
    const matchHeader = document.createElement('th');
    matchHeader.textContent = '关联值';
    matchHeader.classList.add('is-col-match');
    
    headerRow.appendChild(matchHeader);
    
    // 主表字段列
    primaryFields.forEach(field => {
        const th = document.createElement('th');
        th.textContent = `${getTableDisplayName(primaryTable)}-${getColumnDisplayName(field)}`;
        th.classList.add('is-col-primary');
        
        headerRow.appendChild(th);
    });
    
    // 关联表字段列
    secondaryFields.forEach(field => {
        const th = document.createElement('th');
        th.textContent = `${getTableDisplayName(secondaryTable)}-${getColumnDisplayName(field)}`;
        th.classList.add('is-col-secondary');
        
        headerRow.appendChild(th);
    });
    
    table.appendChild(headerRow);
    
    // 创建数据行
    matches.forEach((match, index) => {
        const tr = document.createElement('tr');
        
        // 添加斑马纹效果
        if (index % 2 === 1) {
            tr.classList.add('is-alt');
        }
        
        // 关联值
        const matchTd = document.createElement('td');
        matchTd.textContent = match.matchValue;
        matchTd.style.fontWeight = 'bold';
        matchTd.classList.add('is-match-cell');
        tr.appendChild(matchTd);
        
        // 主表数据
        primaryFields.forEach(field => {
            const td = document.createElement('td');
            td.textContent = match.primary[field];
            tr.appendChild(td);
        });
        
        // 关联表数据
        secondaryFields.forEach(field => {
            const td = document.createElement('td');
            td.textContent = match.secondary[field];
            tr.appendChild(td);
        });
        
        table.appendChild(tr);
    });
    
    results.appendChild(table);
    
    // 添加统计信息
    const stats = document.createElement('div');
    stats.className = 'correlation-stats';
    stats.innerHTML = `
        <div class="correlation-stats-box">
            <h5>关联分析统计</h5>
            <p><strong>关联记录数:</strong> ${matches.length}</p>
            <p><strong>主表记录数:</strong> ${primaryData.length}</p>
            <p><strong>关联表记录数:</strong> ${secondaryData.length}</p>
            <p><strong>关联率:</strong> ${((matches.length / Math.max(primaryData.length, secondaryData.length)) * 100).toFixed(2)}%</p>
            <p><strong>关联字段:</strong> ${getColumnDisplayName(primaryField)} ↔ ${getColumnDisplayName(secondaryField)}</p>
        </div>
    `;
    results.appendChild(stats);
}

function executeTimelineAnalysis() {
    const tableName = document.getElementById('timelineTable').value;
    const timeField = document.getElementById('timeField').value;
    const groupField = document.getElementById('groupField').value;
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    
    if (!tableName || !timeField) {
        alert('请选择数据源和时间字段');
        return;
    }
    
    const results = document.getElementById('timelineResults');
    results.innerHTML = '<h4>时间线分析结果</h4>';
    
    const data = mockData[tableName];
    let filteredData = data;
    
    // 按时间范围筛选
    if (startDate && endDate) {
        filteredData = data.filter(row => {
            const rowDate = new Date(row[timeField]);
            return rowDate >= new Date(startDate) && rowDate <= new Date(endDate);
        });
    }
    
    // 按时间排序
    filteredData.sort((a, b) => new Date(a[timeField]) - new Date(b[timeField]));
    
    // 生成时间线
    filteredData.forEach(row => {
        const div = document.createElement('div');
        div.className = 'timeline-event';
        div.innerHTML = `
            <span class="timeline-date">${row[timeField]}</span>
            <span>${groupField ? `${getColumnDisplayName(groupField)}: ${row[groupField]}` : JSON.stringify(row)}</span>
        `;
        results.appendChild(div);
    });
    
    if (filteredData.length === 0) {
        results.innerHTML += '<p>在指定时间范围内未找到数据</p>';
    }
}

function executeNetworkAnalysis() {
    const nodeTable = document.getElementById('nodeTable').value;
    const nodeIdField = document.getElementById('nodeIdField').value;
    const nodeLabelField = document.getElementById('nodeLabelField').value;
    const edgeTable = document.getElementById('edgeTable').value;
    const edgeFromField = document.getElementById('edgeFromField').value;
    const edgeToField = document.getElementById('edgeToField').value;
    
    if (!nodeTable || !nodeIdField || !nodeLabelField || !edgeTable || !edgeFromField || !edgeToField) {
        alert('请选择所有必需的字段');
        return;
    }
    
    const results = document.getElementById('networkResults');
    results.innerHTML = '<h4>网络关系分析结果</h4>';
    
    const nodes = mockData[nodeTable];
    const edges = mockData[edgeTable];
    
    // 创建简单的网络图
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'network-svg');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '400');
    
    // 计算节点位置
    const nodePositions = {};
    nodes.forEach((node, index) => {
        const angle = (index / nodes.length) * 2 * Math.PI;
        const radius = 150;
        const centerX = 300;
        const centerY = 200;
        
        nodePositions[node[nodeIdField]] = {
            x: centerX + radius * Math.cos(angle),
            y: centerY + radius * Math.sin(angle),
            label: node[nodeLabelField]
        };
    });
    
    // 绘制边
    edges.forEach(edge => {
        const fromPos = nodePositions[edge[edgeFromField]];
        const toPos = nodePositions[edge[edgeToField]];
        
        if (fromPos && toPos) {
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('class', 'network-link');
            line.setAttribute('x1', fromPos.x);
            line.setAttribute('y1', fromPos.y);
            line.setAttribute('x2', toPos.x);
            line.setAttribute('y2', toPos.y);
            svg.appendChild(line);
        }
    });
    
    // 绘制节点
    Object.entries(nodePositions).forEach(([id, pos]) => {
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('class', 'network-node');
        circle.setAttribute('cx', pos.x);
        circle.setAttribute('cy', pos.y);
        circle.setAttribute('r', 20);
        svg.appendChild(circle);
        
        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('class', 'network-text');
        text.setAttribute('x', pos.x);
        text.setAttribute('y', pos.y + 5);
        text.textContent = pos.label;
        svg.appendChild(text);
    });
    
    results.appendChild(svg);
    
    // 添加统计信息
    const stats = document.createElement('div');
    stats.innerHTML = `
        <p><strong>网络统计:</strong></p>
        <p>节点数量: ${nodes.length}</p>
        <p>边数量: ${edges.length}</p>
        <p>网络密度: ${(edges.length / (nodes.length * (nodes.length - 1))).toFixed(3)}</p>
    `;
    results.appendChild(stats);
}

function executePivotAnalysis() {
    const tableName = document.getElementById('pivotTable').value;
    const rowField = document.getElementById('pivotRowField').value;
    const colField = document.getElementById('pivotColField').value;
    const valueField = document.getElementById('pivotValueField').value;
    const aggregation = document.getElementById('pivotAggregation').value;
    
    if (!tableName || !rowField || !colField) {
        alert('请选择数据源、行字段和列字段');
        return;
    }
    
    const results = document.getElementById('pivotResults');
    results.innerHTML = '<h4>数据透视表结果</h4>';
    
    const data = mockData[tableName];
    
    // 构建透视表
    const pivot = {};
    const rowValues = new Set();
    const colValues = new Set();
    
    data.forEach(row => {
        const rowVal = row[rowField];
        const colVal = row[colField];
        const val = valueField ? row[valueField] : 1;
        
        rowValues.add(rowVal);
        colValues.add(colVal);
        
        if (!pivot[rowVal]) pivot[rowVal] = {};
        if (!pivot[rowVal][colVal]) pivot[rowVal][colVal] = [];
        
        pivot[rowVal][colVal].push(val);
    });
    
    // 创建表格
    const table = document.createElement('table');
    table.className = 'pivot-table';
    
    // 表头
    const headerRow = document.createElement('tr');
    headerRow.innerHTML = `<th>${getColumnDisplayName(rowField)} \\ ${getColumnDisplayName(colField)}</th>`;
    Array.from(colValues).forEach(colVal => {
        const th = document.createElement('th');
        th.textContent = colVal;
        headerRow.appendChild(th);
    });
    table.appendChild(headerRow);
    
    // 数据行
    Array.from(rowValues).forEach(rowVal => {
        const tr = document.createElement('tr');
        const th = document.createElement('th');
        th.textContent = rowVal;
        tr.appendChild(th);
        
        Array.from(colValues).forEach(colVal => {
            const td = document.createElement('td');
            const values = pivot[rowVal] && pivot[rowVal][colVal] ? pivot[rowVal][colVal] : [];
            
            let result = 0;
            if (values.length > 0) {
                switch (aggregation) {
                    case 'count':
                        result = values.length;
                        break;
                    case 'sum':
                        result = values.reduce((a, b) => parseFloat(a) + parseFloat(b), 0);
                        break;
                    case 'avg':
                        result = values.reduce((a, b) => parseFloat(a) + parseFloat(b), 0) / values.length;
                        break;
                    case 'max':
                        result = Math.max(...values.map(v => parseFloat(v)));
                        break;
                    case 'min':
                        result = Math.min(...values.map(v => parseFloat(v)));
                        break;
                }
            }
            
            td.textContent = result;
            tr.appendChild(td);
        });
        
        table.appendChild(tr);
    });
    
    results.appendChild(table);
}

function getTableDisplayName(tableName) {
    const displayNames = {
        suspects: '嫌疑人信息',
        transactions: '交易记录',
        communications: '通讯记录',
        accounts: '账户信息'
    };
    return displayNames[tableName] || tableName;
}

// 工作流系统
// 工作流变量将在需要时动态初始化

function openWorkflowDesigner() {
    // 切换到分屏布局
    const workspace = document.querySelector('.workspace');
    const workflowSection = document.getElementById('workflowSection');
    
    // 添加工作流激活状态类
    workspace.classList.add('workflow-active');
    
    // 显示工作流设计器区域
    workflowSection.style.display = 'block';
    
    // 初始化工作流画布
    setTimeout(() => {
        initializeWorkflowCanvas();
    }, 50);
    
    // 设置关闭按钮事件
    document.getElementById('closeWorkflowBtn').addEventListener('click', closeWorkflowDesigner);
}

function closeWorkflowDesigner() {
    // 切换回单屏布局
    const workspace = document.querySelector('.workspace');
    const workflowSection = document.getElementById('workflowSection');
    
    // 移除工作流激活状态类
    workspace.classList.remove('workflow-active');
    
    // 隐藏工作流设计器区域
    workflowSection.style.display = 'none';
}

function initializeWorkflowCanvas() {
    console.log('Initializing workflow canvas');
    
    // 初始化所有工作流变量
    if (typeof window.workflowNodes === 'undefined') {
        window.workflowNodes = [];
    }
    if (typeof window.workflowConnections === 'undefined') {
        window.workflowConnections = [];
    }
    if (typeof window.isConnecting === 'undefined') {
        window.isConnecting = false;
    }
    if (typeof window.connectionStart === 'undefined') {
        window.connectionStart = null;
    }
    if (typeof window.nodeIdCounter === 'undefined') {
        window.nodeIdCounter = 0;
    }
    if (typeof window.selectedNode === 'undefined') {
        window.selectedNode = null;
    }
    
    console.log('Workflow variables initialized:', {
        nodes: window.workflowNodes.length,
        connections: window.workflowConnections.length,
        isConnecting: window.isConnecting
    });
    
    const canvas = document.getElementById('workflowCanvas');
    if (!canvas) {
        console.error('Workflow canvas not found');
        return;
    }
    
    // 直接设置按钮事件（不清理旧的）
    const executeBtn = document.getElementById('executeWorkflow');
    const clearBtn = document.getElementById('clearWorkflow');
    const saveBtn = document.getElementById('saveWorkflow');
    
    if (executeBtn && !executeBtn.hasAttribute('data-initialized')) {
        executeBtn.addEventListener('click', executeWorkflow);
        executeBtn.setAttribute('data-initialized', 'true');
    }
    
    if (clearBtn && !clearBtn.hasAttribute('data-initialized')) {
        clearBtn.addEventListener('click', clearWorkflow);
        clearBtn.setAttribute('data-initialized', 'true');
    }
    
    if (saveBtn && !saveBtn.hasAttribute('data-initialized')) {
        saveBtn.addEventListener('click', saveWorkflow);
        saveBtn.setAttribute('data-initialized', 'true');
    }
    
    // 设置画布点击事件（清除选择）
    if (!canvas.hasAttribute('data-click-initialized')) {
        canvas.addEventListener('click', function(e) {
            // 如果点击的是画布空白区域，清除所有选择
            if (e.target === canvas) {
                clearSelectedConnection();
                if (window.selectedNode) {
                    const nodeElement = document.getElementById(window.selectedNode);
                    if (nodeElement) {
                        nodeElement.classList.remove('selected');
                    }
                    window.selectedNode = null;
                }
            }
        });
        canvas.setAttribute('data-click-initialized', 'true');
    }
    
    // 设置节点创建事件
    setupNodeCreation();
    
    // 初始化键盘快捷键
    initializeKeyboardShortcuts();
    
    console.log('Workflow canvas initialized');
}

function setupNodeCreation() {
    const canvas = document.getElementById('workflowCanvas');
    const paletteItems = document.querySelectorAll('.palette-item');
    
    console.log('Found', paletteItems.length, 'palette items');
    
    paletteItems.forEach((item, index) => {
        // 避免重复绑定
        if (item.hasAttribute('data-initialized')) {
            return;
        }
        
        console.log('Setting up item', index, ':', item.dataset.nodeType);
        
        item.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            const nodeType = this.dataset.nodeType;
            console.log('Clicked node type:', nodeType);
            
            if (!canvas) {
                console.error('Canvas not found');
                return;
            }
            
            // 简单的位置计算
            const x = 100 + Math.random() * 200;
            const y = 100 + Math.random() * 150;
            
            console.log('Creating node at:', x, y);
            
            try {
                // 创建节点
                createWorkflowNode(nodeType, x, y);
                console.log('Node created successfully');
            } catch (error) {
                console.error('Error creating node:', error);
            }
        });
        
        item.setAttribute('data-initialized', 'true');
    });
}

// 移除这个函数，用setupNodeCreation替代

function createWorkflowNode(type, x, y) {
    console.log('Creating workflow node:', type, 'at position:', x, y);
    
    // 确保工作流变量已初始化
    if (typeof window.workflowNodes === 'undefined') {
        console.error('Workflow variables not initialized! Call initializeWorkflowCanvas first.');
        return;
    }
    
    const nodeId = `node_${++window.nodeIdCounter}`;
    const node = {
        id: nodeId,
        type: type,
        x: Math.max(0, x - 60), // 居中并确保不超出边界
        y: Math.max(0, y - 40),
        config: getDefaultNodeConfig(type),
        inputs: [],
        outputs: [],
        data: null
    };
    
    window.workflowNodes.push(node);
    renderWorkflowNode(node);
    updateNodeDisplay(nodeId);
    
    console.log('Node created successfully:', nodeId);
}

function getDefaultNodeConfig(type) {
    // 动态获取当前案例的默认数据源
    let defaultTable = 'suspects';
    const currentCaseData = getCaseData(currentActiveCase);
    if (currentCaseData && currentCaseData.dataSources && currentCaseData.dataSources.length > 0) {
        defaultTable = currentCaseData.dataSources[0].name;
    }
    
    const configs = {
        'data-source': { table: defaultTable },
        'filter': { field: '', operator: 'equals', value: '' },
        'field-select': { selectedFields: [] },
        'field-rename': { fieldMappings: [] },
        'correlation': { primaryField: '', secondaryTable: '', secondaryField: '' },
        'timeline': { timeField: '', groupField: '', startDate: '', endDate: '' },
        'network': { nodeIdField: '', nodeLabelField: '', edgeFromField: '', edgeToField: '' },
        'pivot': { rowField: '', colField: '', valueField: '', aggregation: 'count' },
        'output': { format: 'table' },
        'group-summary': { groupFields: [], summaryFields: [] },
        'sort': { sortRules: [{ field: '', direction: 'asc' }] }
    };
    return configs[type] || {};
}

function renderWorkflowNode(node) {
    console.log('Rendering workflow node:', node.id);
    
    const canvas = document.getElementById('workflowCanvas');
    if (!canvas) {
        console.error('Canvas not found when rendering node');
        return;
    }
    
    // 移除提示文字
    const hint = canvas.querySelector('.canvas-hint');
    if (hint) {
        hint.remove();
    }
    
    const nodeElement = document.createElement('div');
    nodeElement.className = 'workflow-node';
    nodeElement.id = node.id;
    nodeElement.style.left = node.x + 'px';
    nodeElement.style.top = node.y + 'px';
    
    const nodeInfo = getNodeInfo(node.type);
    
    nodeElement.innerHTML = `
        <div class="node-header">
            <div class="node-icon">${lucideIcon(nodeInfo.icon, 18)}</div>
            <div class="node-title">${nodeInfo.title}</div>
        </div>
        <div class="node-status">未配置</div>
        <div class="node-ports">
            ${generateNodePorts(node.type)}
        </div>
    `;
    
    // 添加事件监听
    nodeElement.addEventListener('click', (e) => {
        e.stopPropagation();
        selectNode(node.id);
    });
    
    nodeElement.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        configureNode(node.id);
    });
    
    // 添加拖拽移动功能
    setupNodeDragging(nodeElement, node);
    
    // 添加右键菜单
    setupNodeContextMenu(nodeElement, node);
    
    // 添加端口连接事件
    setTimeout(() => {
        // 处理输入端口（可能有多个）
        const inputPorts = nodeElement.querySelectorAll('.node-port.input');
        const outputPort = nodeElement.querySelector('.node-port.output');
        
        console.log('Setting up port events for node:', node.id);
        console.log('Input ports found:', inputPorts.length);
        console.log('Output port found:', !!outputPort);
        
        // 为每个输入端口添加事件
        inputPorts.forEach((inputPort, index) => {
            const inputNumber = parseInt(inputPort.dataset.input) || (index + 1);
            inputPort.addEventListener('click', (e) => {
                console.log(`Input port ${inputNumber} clicked!`, node.id);
                e.stopPropagation();
                handlePortClick(node.id, 'input', inputNumber);
            });
            
            inputPort.title = `输入端口${inputNumber} - 节点 ${node.id}`;
        });
        
        if (outputPort) {
            outputPort.addEventListener('click', (e) => {
                console.log('Output port clicked!', node.id);
                e.stopPropagation();
                handlePortClick(node.id, 'output');
            });
            
            outputPort.title = `输出端口 - 节点 ${node.id}`;
        }
    }, 10);
    
    canvas.appendChild(nodeElement);
    refreshIcons();
    console.log('Node rendered successfully:', node.id);
}

// 生成节点端口HTML
function generateNodePorts(nodeType) {
    switch (nodeType) {
        case 'data-source':
            // 数据源节点只有输出端口
            return '<div class="node-port output" title="输出端口"></div>';
            
        case 'correlation':
            // 关联节点有两个输入端口和一个输出端口
            return `
                <div class="node-port input input-1" title="输入端口1" data-input="1"></div>
                <div class="node-port input input-2" title="输入端口2" data-input="2"></div>
                <div class="node-port output" title="输出端口"></div>
            `;
            
        default:
            // 其他节点有一个输入端口和一个输出端口
            return `
                <div class="node-port input" title="输入端口"></div>
                <div class="node-port output" title="输出端口"></div>
            `;
    }
}

function getNodeInfo(type) {
    const nodeTypes = {
        'data-source': { icon: 'Activity', title: '数据源' },
        'filter': { icon: 'Search', title: '数据筛选' },
        'field-select': { icon: 'List', title: '字段选择' },
        'field-rename': { icon: 'Tag', title: '修改字段名' },
        'sort': { icon: 'Hash', title: '排序' },
        'correlation': { icon: 'Link', title: '关联分析' },
        'timeline': { icon: 'Activity', title: '时间线分析' },
        'network': { icon: 'Network', title: '网络分析' },
        'pivot': { icon: 'List', title: '数据透视' },
        'group-summary': { icon: 'Activity', title: '分类汇总' },
        'output': { icon: 'Package', title: '输出结果' }
    };
    return nodeTypes[type] || { icon: 'CircleX', title: '未知节点' };
}

function selectNode(nodeId) {
    console.log('Selecting node:', nodeId);
    
    // 清除之前的选择
    document.querySelectorAll('.workflow-node').forEach(node => {
        node.classList.remove('selected');
    });
    
    // 选择当前节点
    const nodeElement = document.getElementById(nodeId);
    if (nodeElement) {
        nodeElement.classList.add('selected');
        window.selectedNode = nodeId;
        console.log('Node selected:', nodeId);
    }
}

// 设置字段选择节点的交互逻辑
function setupFieldSelectionInteractions() {
    // 全选按钮
    const selectAllBtn = document.getElementById('selectAllFields');
    if (selectAllBtn) {
        selectAllBtn.addEventListener('click', function() {
            const checkboxes = document.querySelectorAll('input[name="selectedFields"]');
            checkboxes.forEach(cb => cb.checked = true);
            updateSelectedCount();
        });
    }
    
    // 清空按钮
    const clearAllBtn = document.getElementById('clearAllFields');
    if (clearAllBtn) {
        clearAllBtn.addEventListener('click', function() {
            const checkboxes = document.querySelectorAll('input[name="selectedFields"]');
            checkboxes.forEach(cb => cb.checked = false);
            updateSelectedCount();
        });
    }
    
    // 复选框变化事件
    const checkboxes = document.querySelectorAll('input[name="selectedFields"]');
    checkboxes.forEach(cb => {
        cb.addEventListener('change', updateSelectedCount);
    });
    
    // 初始化计数
    updateSelectedCount();
}

// 更新选中字段计数
function updateSelectedCount() {
    const selectedCheckboxes = document.querySelectorAll('input[name="selectedFields"]:checked');
    const countElement = document.getElementById('selectedCount');
    if (countElement) {
        countElement.textContent = selectedCheckboxes.length;
    }
}

// 设置字段重命名节点的交互逻辑
function setupFieldRenameInteractions() {
    // 添加映射按钮
    const addMappingBtn = document.getElementById('addFieldMapping');
    if (addMappingBtn) {
        addMappingBtn.addEventListener('click', addFieldMapping);
    }
    
    // 清空所有映射按钮
    const clearAllBtn = document.getElementById('clearAllMappings');
    if (clearAllBtn) {
        clearAllBtn.addEventListener('click', clearAllFieldMappings);
    }
    
    // 为现有的映射项添加事件监听器
    setupMappingItemEvents();
    
    // 初始化映射计数
    updateMappingCount();
}

// 添加字段映射
function addFieldMapping() {
    const mappingList = document.getElementById('fieldMappingList');
    if (!mappingList) return;
    
    const availableFields = getAvailableFieldsForRename();
    const currentMappings = getCurrentFieldMappings();
    const newIndex = currentMappings.length;
    
    const mappingHtml = `
        <div class="field-mapping-item" data-index="${newIndex}">
            <div class="mapping-row">
                <div class="original-field">
                    <label>原字段名:</label>
                    <select class="original-field-select" data-index="${newIndex}">
                        <option value="">请选择字段</option>
                        ${availableFields.map(field => `
                            <option value="${field}">${getColumnDisplayName(field)} (${field})</option>
                        `).join('')}
                    </select>
                </div>
                <div class="new-field">
                    <label>新字段名:</label>
                    <input type="text" class="new-field-input" data-index="${newIndex}" placeholder="输入新字段名">
                </div>
                <div class="mapping-actions">
                    <button type="button" class="btn btn-sm btn-danger remove-mapping" data-index="${newIndex}">删除</button>
                </div>
            </div>
        </div>
    `;
    
    mappingList.insertAdjacentHTML('beforeend', mappingHtml);
    setupMappingItemEvents();
    updateMappingCount();
}

// 清空所有字段映射
function clearAllFieldMappings() {
    const mappingList = document.getElementById('fieldMappingList');
    if (mappingList) {
        mappingList.innerHTML = '';
        updateMappingCount();
    }
}

// 为映射项设置事件监听器
function setupMappingItemEvents() {
    // 删除映射按钮
    document.querySelectorAll('.remove-mapping').forEach(btn => {
        btn.removeEventListener('click', removeMappingHandler);
        btn.addEventListener('click', removeMappingHandler);
    });
    
    // 原字段选择变化
    document.querySelectorAll('.original-field-select').forEach(select => {
        select.removeEventListener('change', validateMappings);
        select.addEventListener('change', validateMappings);
    });
    
    // 新字段名输入变化
    document.querySelectorAll('.new-field-input').forEach(input => {
        input.removeEventListener('input', validateMappings);
        input.addEventListener('input', validateMappings);
    });
}

// 删除映射处理器
function removeMappingHandler(event) {
    const mappingItem = event.target.closest('.field-mapping-item');
    if (mappingItem) {
        mappingItem.remove();
        updateMappingCount();
        validateMappings();
    }
}

// 获取可用字段列表
function getAvailableFieldsForRename() {
    if (!window.selectedNode) return [];
    
    const node = window.workflowNodes.find(n => n.id === window.selectedNode);
    if (!node) return [];
    
    const upstreamNodes = getUpstreamNodes(node.id);
    if (upstreamNodes.length === 0) return [];
    
    try {
        const upstreamNode = upstreamNodes[0].node;
        const outputData = executeNode(upstreamNode);
        if (outputData && outputData.length > 0) {
            return Object.keys(outputData[0]);
        }
    } catch (error) {
        console.log('无法获取上游节点输出数据，使用静态字段定义:', error.message);
        const upstreamNode = upstreamNodes[0].node;
        return getNodeOutputFields(upstreamNode);
    }
    
    return [];
}

// 获取当前字段映射配置
function getCurrentFieldMappings() {
    const mappings = [];
    document.querySelectorAll('.field-mapping-item').forEach(item => {
        const originalSelect = item.querySelector('.original-field-select');
        const newInput = item.querySelector('.new-field-input');
        
        if (originalSelect && newInput) {
            mappings.push({
                originalField: originalSelect.value,
                newField: newInput.value.trim()
            });
        }
    });
    return mappings;
}

// 验证映射配置
function validateMappings() {
    const mappings = getCurrentFieldMappings();
    const usedOriginalFields = new Set();
    const usedNewFields = new Set();
    let hasErrors = false;
    
    document.querySelectorAll('.field-mapping-item').forEach((item, index) => {
        const originalSelect = item.querySelector('.original-field-select');
        const newInput = item.querySelector('.new-field-input');
        const mapping = mappings[index];
        
        // 重置样式
        item.classList.remove('duplicate', 'error');
        newInput.classList.remove('error');
        
        // 验证原字段重复
        if (mapping.originalField && usedOriginalFields.has(mapping.originalField)) {
            item.classList.add('duplicate');
            hasErrors = true;
        } else if (mapping.originalField) {
            usedOriginalFields.add(mapping.originalField);
        }
        
        // 验证新字段名
        if (mapping.originalField && !mapping.newField) {
            newInput.classList.add('error');
            hasErrors = true;
        }
        
        // 验证新字段名重复
        if (mapping.newField && usedNewFields.has(mapping.newField)) {
            item.classList.add('error');
            newInput.classList.add('error');
            hasErrors = true;
        } else if (mapping.newField) {
            usedNewFields.add(mapping.newField);
        }
    });
    
    return !hasErrors;
}

// 更新映射计数
function updateMappingCount() {
    const mappingItems = document.querySelectorAll('.field-mapping-item');
    const countElement = document.getElementById('mappingCount');
    if (countElement) {
        countElement.textContent = mappingItems.length;
    }
}

// 设置排序节点的交互逻辑
function setupSortInteractions() {
    // 添加排序规则按钮
    const addRuleBtn = document.getElementById('addSortRule');
    if (addRuleBtn) {
        addRuleBtn.addEventListener('click', addSortRule);
    }
    
    // 清空所有排序规则按钮
    const clearAllBtn = document.getElementById('clearAllSortRules');
    if (clearAllBtn) {
        clearAllBtn.addEventListener('click', clearAllSortRules);
    }
    
    // 为现有的排序规则添加事件监听器
    setupSortRuleEvents();
    
    // 初始化排序规则计数
    updateSortRuleCount();
}

// 添加排序规则
function addSortRule() {
    const rulesList = document.getElementById('sortRulesList');
    if (!rulesList) return;
    
    const availableFields = getAvailableFieldsForSort();
    const currentRules = getCurrentSortRules();
    const newIndex = currentRules.length;
    
    const ruleHtml = `
        <div class="sort-rule-item" data-index="${newIndex}">
            <div class="sort-rule-row">
                <div class="sort-field">
                    <label>排序字段:</label>
                    <select class="sort-field-select" data-index="${newIndex}">
                        <option value="">请选择字段</option>
                        ${availableFields.map(field => `
                            <option value="${field}">${getColumnDisplayName(field)} (${field})</option>
                        `).join('')}
                    </select>
                </div>
                <div class="sort-direction">
                    <label>排序方向:</label>
                    <select class="sort-direction-select" data-index="${newIndex}">
                        <option value="asc">升序 (A→Z, 1→9)</option>
                        <option value="desc">降序 (Z→A, 9→1)</option>
                    </select>
                </div>
                <div class="sort-priority">
                    <label>优先级:</label>
                    <span class="priority-display">${newIndex + 1}</span>
                </div>
                <div class="sort-actions">
                    <button type="button" class="btn btn-sm move-up" data-index="${newIndex}" ${newIndex === 0 ? 'disabled' : ''}>↑</button>
                    <button type="button" class="btn btn-sm move-down" data-index="${newIndex}">↓</button>
                    <button type="button" class="btn btn-sm btn-danger remove-sort-rule" data-index="${newIndex}">删除</button>
                </div>
            </div>
        </div>
    `;
    
    rulesList.insertAdjacentHTML('beforeend', ruleHtml);
    setupSortRuleEvents();
    updateSortRuleCount();
    updateSortPriorities();
}

// 清空所有排序规则
function clearAllSortRules() {
    const rulesList = document.getElementById('sortRulesList');
    if (rulesList) {
        rulesList.innerHTML = '';
        updateSortRuleCount();
    }
}

// 为排序规则设置事件监听器
function setupSortRuleEvents() {
    // 删除规则按钮
    document.querySelectorAll('.remove-sort-rule').forEach(btn => {
        btn.removeEventListener('click', removeSortRuleHandler);
        btn.addEventListener('click', removeSortRuleHandler);
    });
    
    // 上移按钮
    document.querySelectorAll('.move-up').forEach(btn => {
        btn.removeEventListener('click', moveUpHandler);
        btn.addEventListener('click', moveUpHandler);
    });
    
    // 下移按钮
    document.querySelectorAll('.move-down').forEach(btn => {
        btn.removeEventListener('click', moveDownHandler);
        btn.addEventListener('click', moveDownHandler);
    });
}

// 删除排序规则处理器
function removeSortRuleHandler(e) {
    const ruleItem = e.target.closest('.sort-rule-item');
    if (ruleItem) {
        ruleItem.remove();
        updateSortRuleCount();
        updateSortPriorities();
    }
}

// 上移处理器
function moveUpHandler(e) {
    const ruleItem = e.target.closest('.sort-rule-item');
    const prevItem = ruleItem.previousElementSibling;
    if (prevItem) {
        ruleItem.parentNode.insertBefore(ruleItem, prevItem);
        updateSortPriorities();
    }
}

// 设置分类汇总节点的交互逻辑
function setupGroupSummaryInteractions() {
    // 添加汇总字段按钮
    const addSummaryBtn = document.getElementById('addSummaryField');
    if (addSummaryBtn) {
        addSummaryBtn.addEventListener('click', addSummaryField);
    }
    
    // 清空所有汇总字段按钮
    const clearAllBtn = document.getElementById('clearAllSummaryFields');
    if (clearAllBtn) {
        clearAllBtn.addEventListener('click', clearAllSummaryFields);
    }
    
    // 为现有的汇总字段添加事件监听器
    setupSummaryFieldEvents();
    
    // 初始化汇总字段计数
    updateSummaryFieldCount();
}

// 添加汇总字段
function addSummaryField() {
    const fieldsList = document.getElementById('summaryFieldsList');
    if (!fieldsList) return;
    
    const availableFields = getAvailableFieldsForGroupSummary();
    const currentFields = getCurrentSummaryFields();
    const newIndex = currentFields.length;
    
    const fieldHtml = `
        <div class="summary-field-item" data-index="${newIndex}">
            <div class="summary-row">
                <div class="summary-field">
                    <label>字段:</label>
                    <select class="summary-field-select" data-index="${newIndex}">
                        <option value="">请选择字段</option>
                        ${availableFields.map(field => `
                            <option value="${field}">${getColumnDisplayName(field)} (${field})</option>
                        `).join('')}
                    </select>
                </div>
                <div class="summary-function">
                    <label>汇总函数:</label>
                    <select class="summary-function-select" data-index="${newIndex}">
                        <option value="count">计数 (COUNT)</option>
                        <option value="sum">求和 (SUM)</option>
                        <option value="avg">平均值 (AVG)</option>
                        <option value="max">最大值 (MAX)</option>
                        <option value="min">最小值 (MIN)</option>
                    </select>
                </div>
                <div class="summary-alias">
                    <label>别名:</label>
                    <input type="text" class="summary-alias-input" data-index="${newIndex}" placeholder="汇总字段别名">
                </div>
                <div class="summary-actions">
                    <button type="button" class="btn btn-sm btn-danger remove-summary-field" data-index="${newIndex}">删除</button>
                </div>
            </div>
        </div>
    `;
    
    fieldsList.insertAdjacentHTML('beforeend', fieldHtml);
    setupSummaryFieldEvents();
    updateSummaryFieldCount();
}

// 清空所有汇总字段
function clearAllSummaryFields() {
    const fieldsList = document.getElementById('summaryFieldsList');
    if (fieldsList) {
        fieldsList.innerHTML = '';
        updateSummaryFieldCount();
    }
}

// 为汇总字段设置事件监听器
function setupSummaryFieldEvents() {
    // 删除汇总字段按钮
    document.querySelectorAll('.remove-summary-field').forEach(btn => {
        btn.removeEventListener('click', removeSummaryFieldHandler);
        btn.addEventListener('click', removeSummaryFieldHandler);
    });
}

// 删除汇总字段处理器
function removeSummaryFieldHandler(e) {
    const fieldItem = e.target.closest('.summary-field-item');
    if (fieldItem) {
        fieldItem.remove();
        updateSummaryFieldCount();
    }
}

// 获取可用字段列表（用于分类汇总）
function getAvailableFieldsForGroupSummary() {
    const node = window.workflowNodes.find(n => n.id === window.selectedNode);
    if (!node) return [];
    
    const upstreamNodes = getUpstreamNodes(node.id);
    if (upstreamNodes.length > 0) {
        return getNodeOutputFields(upstreamNodes[0].node);
    }
    
    return [];
}

// 获取当前汇总字段配置
function getCurrentSummaryFields() {
    const fieldItems = document.querySelectorAll('.summary-field-item');
    const fields = [];
    
    fieldItems.forEach((item, index) => {
        const fieldSelect = item.querySelector('.summary-field-select');
        const functionSelect = item.querySelector('.summary-function-select');
        const aliasInput = item.querySelector('.summary-alias-input');
        
        fields.push({
            field: fieldSelect ? fieldSelect.value : '',
            function: functionSelect ? functionSelect.value : 'count',
            alias: aliasInput ? aliasInput.value : ''
        });
    });
    
    return fields;
}

// 更新汇总字段计数
function updateSummaryFieldCount() {
    const countElement = document.getElementById('summaryFieldCount');
    if (countElement) {
        const fieldItems = document.querySelectorAll('.summary-field-item');
        countElement.textContent = fieldItems.length;
    }
}

// 设置输出节点的交互逻辑
function setupOutputInteractions() {
    // 输出格式变化时显示/隐藏相关选项
    const formatSelect = document.getElementById('config_outputFormat');
    if (formatSelect) {
        formatSelect.addEventListener('change', function() {
            const csvOptions = document.querySelector('.csv-options');
            if (csvOptions) {
                csvOptions.style.display = this.value === 'csv' ? 'block' : 'none';
            }
        });
    }
    
    // 测试导出按钮
    const testExportBtn = document.getElementById('testExportBtn');
    if (testExportBtn) {
        testExportBtn.addEventListener('click', testExport);
    }
    
    // 预览数据按钮
    const previewDataBtn = document.getElementById('previewDataBtn');
    if (previewDataBtn) {
        previewDataBtn.addEventListener('click', previewOutputData);
    }
}

// 测试导出功能
function testExport() {
    const node = window.workflowNodes.find(n => n.id === window.selectedNode);
    if (!node) return;
    
    // 获取上游数据
    const upstreamNodes = getUpstreamNodes(node.id);
    if (upstreamNodes.length === 0) {
        alert('请先连接上游节点');
        return;
    }
    
    try {
        // 执行上游节点获取数据
        const upstreamNode = upstreamNodes[0].node;
        const testData = executeNode(upstreamNode);
        
        if (!testData || testData.length === 0) {
            alert('上游节点没有数据可供导出');
            return;
        }
        
        // 使用前5条数据进行测试
        const sampleData = testData.slice(0, 5);
        
        // 获取当前配置
        const config = getCurrentOutputConfig();
        
        // 执行测试导出
        exportData(sampleData, { ...config, fileName: config.fileName + '_test' });
        
        alert(`测试导出成功！已导出 ${sampleData.length} 条样本数据`);
        
    } catch (error) {
        alert(`测试导出失败：${error.message}`);
        console.error('测试导出错误:', error);
    }
}

// 预览输出数据
function previewOutputData() {
    const node = window.workflowNodes.find(n => n.id === window.selectedNode);
    if (!node) return;
    
    // 获取上游数据
    const upstreamNodes = getUpstreamNodes(node.id);
    if (upstreamNodes.length === 0) {
        alert('请先连接上游节点');
        return;
    }
    
    try {
        // 执行上游节点获取数据
        const upstreamNode = upstreamNodes[0].node;
        const data = executeNode(upstreamNode);
        
        if (!data || data.length === 0) {
            alert('上游节点没有数据可供预览');
            return;
        }
        
        // 显示数据预览
        showDataPreview(data);
        
    } catch (error) {
        alert(`数据预览失败：${error.message}`);
        console.error('数据预览错误:', error);
    }
}

// 获取当前输出配置
function getCurrentOutputConfig() {
    return {
        outputFormat: document.getElementById('config_outputFormat')?.value || 'json',
        fileName: document.getElementById('config_fileName')?.value || 'analysis_result',
        includeHeader: document.getElementById('config_includeHeader')?.value === 'true',
        encoding: document.getElementById('config_encoding')?.value || 'utf8',
        csvSeparator: document.getElementById('config_csvSeparator')?.value || ',',
        autoDownload: document.getElementById('config_autoDownload')?.value === 'true',
        showPreview: document.getElementById('config_showPreview')?.value === 'true'
    };
}

// 显示数据预览
function showDataPreview(data) {
    const previewData = data.slice(0, 10); // 只显示前10条
    const columns = previewData.length > 0 ? Object.keys(previewData[0]) : [];

    let previewHtml = '<div class="data-preview-modal">'
        + '<div class="data-preview-panel">'
        + '<div class="data-preview-bar">'
        + '<h3>数据预览 (前10条记录，共' + data.length + '条)</h3>'
        + '<button type="button" class="btn btn-danger preview-close" onclick="this.closest(\'.data-preview-modal\').remove()">关闭</button>'
        + '</div>'
        + '<div class="data-preview-scroll">'
        + '<table class="preview-table"><thead><tr>';

    columns.forEach(function (key) {
        previewHtml += '<th>' + getColumnDisplayName(key) + '</th>';
    });

    previewHtml += '</tr></thead><tbody>';

    previewData.forEach(function (row) {
        previewHtml += '<tr>';
        Object.values(row).forEach(function (value) {
            const displayValue = value === null || value === undefined ? '' : String(value);
            previewHtml += '<td>' + displayValue + '</td>';
        });
        previewHtml += '</tr>';
    });

    previewHtml += '</tbody></table></div></div></div>';

    document.body.insertAdjacentHTML('beforeend', previewHtml);
}

// 导出数据函数
function exportData(data, config) {
    if (!data || data.length === 0) {
        throw new Error('没有数据可供导出');
    }
    
    const { outputFormat, fileName, includeHeader, encoding, csvSeparator, autoDownload } = config;
    
    let content = '';
    let mimeType = '';
    let fileExtension = '';
    
    switch (outputFormat) {
        case 'json':
            content = JSON.stringify(data, null, 2);
            mimeType = 'application/json';
            fileExtension = 'json';
            break;
            
        case 'csv':
            content = convertToCSV(data, includeHeader, csvSeparator);
            mimeType = 'text/csv';
            fileExtension = 'csv';
            break;
            
        case 'excel':
            // 简化的Excel格式（实际上是CSV，但用Excel扩展名）
            content = convertToCSV(data, includeHeader, ',');
            mimeType = 'application/vnd.ms-excel';
            fileExtension = 'xls';
            break;
            
        case 'txt':
            content = convertToText(data, includeHeader);
            mimeType = 'text/plain';
            fileExtension = 'txt';
            break;
            
        default:
            throw new Error(`不支持的输出格式: ${outputFormat}`);
    }
    
    if (autoDownload) {
        downloadFile(content, `${fileName}.${fileExtension}`, mimeType);
    }
    
    return content;
}

// 转换为CSV格式
function convertToCSV(data, includeHeader = true, separator = ',') {
    if (!data || data.length === 0) return '';
    
    const headers = Object.keys(data[0]);
    let csv = '';
    
    // 添加表头
    if (includeHeader) {
        csv += headers.map(header => `"${getColumnDisplayName(header)}"`).join(separator) + '\n';
    }
    
    // 添加数据行
    data.forEach(row => {
        const values = headers.map(header => {
            const value = row[header];
            if (value === null || value === undefined) return '""';
            return `"${String(value).replace(/"/g, '""')}"`;
        });
        csv += values.join(separator) + '\n';
    });
    
    return csv;
}

// 转换为文本格式
function convertToText(data, includeHeader = true) {
    if (!data || data.length === 0) return '';
    
    const headers = Object.keys(data[0]);
    let text = '';
    
    // 添加表头
    if (includeHeader) {
        text += headers.map(header => getColumnDisplayName(header)).join('\t') + '\n';
        text += headers.map(() => '---').join('\t') + '\n';
    }
    
    // 添加数据行
    data.forEach(row => {
        const values = headers.map(header => {
            const value = row[header];
            return value === null || value === undefined ? '' : String(value);
        });
        text += values.join('\t') + '\n';
    });
    
    return text;
}

// 下载文件
function downloadFile(content, fileName, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.style.display = 'none';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // 清理URL对象
    setTimeout(() => URL.revokeObjectURL(url), 100);
}

// 下移处理器
function moveDownHandler(e) {
    const ruleItem = e.target.closest('.sort-rule-item');
    const nextItem = ruleItem.nextElementSibling;
    if (nextItem) {
        ruleItem.parentNode.insertBefore(nextItem, ruleItem);
        updateSortPriorities();
    }
}

// 更新排序规则计数
function updateSortRuleCount() {
    const ruleItems = document.querySelectorAll('.sort-rule-item');
    const countElement = document.getElementById('sortRuleCount');
    if (countElement) {
        countElement.textContent = ruleItems.length;
    }
}

// 更新排序优先级显示
function updateSortPriorities() {
    const ruleItems = document.querySelectorAll('.sort-rule-item');
    ruleItems.forEach((item, index) => {
        const priorityDisplay = item.querySelector('.priority-display');
        if (priorityDisplay) {
            priorityDisplay.textContent = index + 1;
        }
        
        // 更新上移下移按钮状态
        const moveUpBtn = item.querySelector('.move-up');
        const moveDownBtn = item.querySelector('.move-down');
        if (moveUpBtn) {
            moveUpBtn.disabled = index === 0;
        }
        if (moveDownBtn) {
            moveDownBtn.disabled = index === ruleItems.length - 1;
        }
    });
}

// 获取可用于排序的字段
function getAvailableFieldsForSort() {
    const node = window.workflowNodes.find(n => n.id === window.selectedNode);
    if (!node) return [];
    
    const upstreamNodes = getUpstreamNodes(node.id);
    if (upstreamNodes.length > 0) {
        const upstreamNode = upstreamNodes[0].node;
        return getNodeOutputFields(upstreamNode);
    }
    return [];
}

// 获取当前排序规则
function getCurrentSortRules() {
    const ruleItems = document.querySelectorAll('.sort-rule-item');
    const rules = [];
    
    ruleItems.forEach(item => {
        const fieldSelect = item.querySelector('.sort-field-select');
        const directionSelect = item.querySelector('.sort-direction-select');
        
        if (fieldSelect && directionSelect) {
            rules.push({
                field: fieldSelect.value,
                direction: directionSelect.value
            });
        }
    });
    
    return rules;
}

function configureNode(nodeId) {
    const node = window.workflowNodes.find(n => n.id === nodeId);
    if (!node) return;
    
    const modal = document.getElementById('nodeConfigModal');
    const title = document.getElementById('nodeConfigTitle');
    const content = document.getElementById('nodeConfigContent');
    
    title.textContent = `配置${getNodeInfo(node.type).title}节点`;
    content.innerHTML = generateNodeConfigForm(node);
    refreshIcons();
    
    modal.style.display = 'block';
    window.selectedNode = nodeId;
    
    // 为字段选择节点添加交互逻辑
    if (node.type === 'field-select') {
        setTimeout(setupFieldSelectionInteractions, 100);
    }
    
    // 为字段重命名节点添加交互逻辑
    if (node.type === 'field-rename') {
        setTimeout(setupFieldRenameInteractions, 100);
    }
    
    // 为排序节点添加交互逻辑
    if (node.type === 'sort') {
        setTimeout(setupSortInteractions, 100);
    }
    
    // 为分类汇总节点添加交互逻辑
    if (node.type === 'group-summary') {
        setTimeout(setupGroupSummaryInteractions, 100);
    }
    
    // 为输出节点添加交互逻辑
    if (node.type === 'output') {
        setTimeout(setupOutputInteractions, 100);
    }
}

// 获取节点的上游连接
function getUpstreamNodes(nodeId, inputPort = null) {
    if (!window.workflowConnections) return [];
    
    let connections = window.workflowConnections.filter(conn => conn.to === nodeId);
    
    // 如果指定了输入端口，只返回连接到该端口的节点
    if (inputPort !== null) {
        connections = connections.filter(conn => {
            // 确保类型一致的比较
            const connInputPort = parseInt(conn.inputPort) || 1;
            const targetInputPort = parseInt(inputPort);
            return connInputPort === targetInputPort;
        });
    }
    
    return connections
        .map(conn => {
            const upstreamNode = window.workflowNodes.find(n => n.id === conn.from);
            return {
                node: upstreamNode,
                inputPort: parseInt(conn.inputPort) || 1
            };
        })
        .filter(item => item.node !== undefined);
}

// 获取节点的输出字段
function getNodeOutputFields(node) {
    if (!node || !node.config) return [];
    
    switch (node.type) {
        case 'data-source':
            // 根据选择的数据表返回字段
            const tableName = node.config.table;
            if (tableName && mockData[tableName] && mockData[tableName].length > 0) {
                return Object.keys(mockData[tableName][0]);
            }
            return [];
            
        case 'filter':
            // 筛选节点输出与输入相同的字段
            const upstreamNodes = getUpstreamNodes(node.id);
            if (upstreamNodes.length > 0) {
                return getNodeOutputFields(upstreamNodes[0].node);
            }
            return [];
            
        case 'field-select':
            // 字段选择节点输出用户选择的字段
            if (node.config.selectedFields && node.config.selectedFields.length > 0) {
                return node.config.selectedFields;
            }
            // 如果没有选择字段，返回上游的所有字段
            const upstreamNodesFieldSelect = getUpstreamNodes(node.id);
            if (upstreamNodesFieldSelect.length > 0) {
                return getNodeOutputFields(upstreamNodesFieldSelect[0].node);
            }
            return [];
            
        case 'field-rename':
            // 字段重命名节点输出重命名后的字段
            const upstreamNodesRename = getUpstreamNodes(node.id);
            if (upstreamNodesRename.length > 0) {
                const upstreamFields = getNodeOutputFields(upstreamNodesRename[0].node);
                const fieldMappings = node.config.fieldMappings || [];
                
                // 应用字段重命名映射
                return upstreamFields.map(field => {
                    const mapping = fieldMappings.find(m => m.originalField === field);
                    return mapping && mapping.newField ? mapping.newField : field;
                });
            }
            return [];
            
        case 'correlation':
            // 关联分析节点的输出字段包括两个输入的所有字段
            const upstreamNodesCorr = getUpstreamNodes(node.id);
            if (upstreamNodesCorr.length >= 2) {
                const input1Node = upstreamNodesCorr.find(n => n.inputPort === 1)?.node;
                const input2Node = upstreamNodesCorr.find(n => n.inputPort === 2)?.node;
                
                if (input1Node && input2Node) {
                    const input1Fields = getNodeOutputFields(input1Node);
                    const input2Fields = getNodeOutputFields(input2Node);
                    
                    // 第二个输入的字段加上 related_ 前缀
                    const relatedFields = input2Fields.map(field => `related_${field}`);
                    
                    // 合并所有字段，包括关联元数据字段
                    return [...input1Fields, ...relatedFields, '_correlation_field', '_correlation_value'];
                }
            }
            return [];
            
        case 'group-summary':
            // 分类汇总节点输出分组字段和汇总字段
            const groupFields = node.config.groupFields || [];
            const summaryFields = node.config.summaryFields || [];
            const outputFields = [...groupFields];
            
            summaryFields.forEach(summary => {
                if (summary.field && summary.function) {
                    const aliasName = summary.alias || `${summary.function}_${summary.field}`;
                    outputFields.push(aliasName);
                }
            });
            
            return outputFields;
            
        case 'timeline':
        case 'network':
        case 'pivot':
            // 其他分析节点的输出字段取决于具体的分析类型
            // 这里简化处理，返回上游字段
            const upstreamNodesAnalysis = getUpstreamNodes(node.id);
            if (upstreamNodesAnalysis.length > 0) {
                return getNodeOutputFields(upstreamNodesAnalysis[0].node);
            }
            return [];
            
        default:
            return [];
    }
}

// 生成字段选择下拉框
function generateFieldSelect(fieldId, selectedValue, availableFields, placeholder = '选择字段') {
    let options = `<option value="">${placeholder}</option>`;
    
    availableFields.forEach(field => {
        const displayName = getColumnDisplayName(field);
        const selected = selectedValue === field ? 'selected' : '';
        options += `<option value="${field}" ${selected}>${displayName}</option>`;
    });
    
    return `<select id="${fieldId}">${options}</select>`;
}

// 获取上游节点的实际输出数据字段
function getUpstreamOutputFields(node) {
    const upstreamNodes = getUpstreamNodes(node.id);
    if (upstreamNodes.length === 0) return [];
    
    try {
        // 执行上游节点获取实际输出数据
        const upstreamNode = upstreamNodes[0].node;
        const outputData = executeNode(upstreamNode);
        
        if (outputData && outputData.length > 0) {
            // 从实际数据中提取字段名
            return Object.keys(outputData[0]);
        }
    } catch (error) {
        console.log('无法获取上游节点输出数据，使用静态字段定义:', error.message);
        // 如果执行失败，回退到静态字段定义
        const upstreamNode = upstreamNodes[0].node;
        return getNodeOutputFields(upstreamNode);
    }
    
    return [];
}

function generateNodeConfigForm(node) {
    let form = '';
    
    // 获取上游节点的字段
    const upstreamNodes = getUpstreamNodes(node.id);
    console.log(`节点 ${node.id} 的上游节点:`, upstreamNodes);
    
    let availableFields = [];
    if (upstreamNodes.length > 0) {
        // 对于字段选择节点，使用实际输出数据的字段
        if (node.type === 'field-select') {
            availableFields = getUpstreamOutputFields(node);
        } else {
            // 其他节点使用静态字段定义
            const upstreamNode = upstreamNodes[0].node;
            availableFields = getNodeOutputFields(upstreamNode);
        }
        console.log(`从上游节点获取的字段:`, availableFields);
    }
    
    console.log(`生成节点 ${node.id} 的配置表单，上游节点:`, upstreamNodes.length, '可用字段:', availableFields);
    
    switch (node.type) {
        case 'data-source':
            // 动态生成当前案例的数据表选项
            const currentCaseData = getCaseData(currentActiveCase);
            let tableOptions = '';
            
            if (currentCaseData && currentCaseData.dataSources) {
                tableOptions = currentCaseData.dataSources.map(source => {
                    const isSelected = node.config.table === source.name ? 'selected' : '';
                    return `<option value="${source.name}" ${isSelected}>${source.label}</option>`;
                }).join('');
            } else {
                // 如果没有案例数据，使用默认选项
                tableOptions = `
                    <option value="suspects" ${node.config.table === 'suspects' ? 'selected' : ''}>嫌疑人信息</option>
                    <option value="transactions" ${node.config.table === 'transactions' ? 'selected' : ''}>交易记录</option>
                    <option value="communications" ${node.config.table === 'communications' ? 'selected' : ''}>通讯记录</option>
                    <option value="accounts" ${node.config.table === 'accounts' ? 'selected' : ''}>账户信息</option>
                `;
            }
            
            form = `
                <div class="config-field">
                    <label>数据表:</label>
                    <select id="config_table">
                        ${tableOptions}
                    </select>
                </div>
                <div class="config-info">
                    <small class="config-info-hint">当前案例: ${currentCaseData ? currentCaseData.title : '未知案例'}</small>
                </div>
            `;
            break;
            
        case 'filter':
            if (availableFields.length > 0) {
                form = `
                    <div class="config-field">
                        <label>筛选字段:</label>
                        ${generateFieldSelect('config_field', node.config.field, availableFields, '选择要筛选的字段')}
                    </div>
                    <div class="config-field">
                        <label>操作符:</label>
                        <select id="config_operator">
                            <option value="equals" ${node.config.operator === 'equals' ? 'selected' : ''}>等于</option>
                            <option value="contains" ${node.config.operator === 'contains' ? 'selected' : ''}>包含</option>
                            <option value="greater" ${node.config.operator === 'greater' ? 'selected' : ''}>大于</option>
                            <option value="less" ${node.config.operator === 'less' ? 'selected' : ''}>小于</option>
                        </select>
                    </div>
                    <div class="config-field">
                        <label>筛选值:</label>
                        <input type="text" id="config_value" value="${node.config.value || ''}" placeholder="筛选值">
                    </div>
                `;
            } else {
                form = `
                    <div class="config-notice">
                        <p><i class="cw-icon" data-lucide="ShieldAlert" data-lucide-size="14"></i> 请先连接数据源节点</p>
                        <p>筛选节点需要从上游节点获取字段信息</p>
                    </div>
                `;
            }
            break;
            
        case 'field-select':
            if (availableFields.length > 0) {
                const selectedFields = node.config.selectedFields || [];
                
                form = `
                    <div class="config-section">
                        <h4>选择要输出的字段</h4>
                        <div class="field-selection-container">
                            <div class="field-selection-header">
                                <button type="button" id="selectAllFields" class="btn btn-sm">全选</button>
                                <button type="button" id="clearAllFields" class="btn btn-sm">清空</button>
                                <span class="selected-count">已选择: <span id="selectedCount">${selectedFields.length}</span> / ${availableFields.length}</span>
                            </div>
                            <div class="field-selection-list">
                                ${availableFields.map(field => {
                                    const isSelected = selectedFields.includes(field);
                                    const displayName = getColumnDisplayName(field);
                                    return `
                                        <label class="field-checkbox">
                                            <input type="checkbox" name="selectedFields" value="${field}" ${isSelected ? 'checked' : ''}>
                                            <span class="field-name">${displayName}</span>
                                            <span class="field-key">(${field})</span>
                                        </label>
                                    `;
                                }).join('')}
                            </div>
                        </div>
                        
                        <div class="config-field">
                            <label>字段排序:</label>
                            <select id="config_fieldOrder">
                                <option value="original" ${node.config.fieldOrder === 'original' ? 'selected' : ''}>保持原顺序</option>
                                <option value="alphabetical" ${node.config.fieldOrder === 'alphabetical' ? 'selected' : ''}>按字母排序</option>
                                <option value="custom" ${node.config.fieldOrder === 'custom' ? 'selected' : ''}>自定义顺序</option>
                            </select>
                        </div>
                    </div>
                `;
            } else {
                form = `
                    <div class="config-notice">
                        <p><i class="cw-icon" data-lucide="ShieldAlert" data-lucide-size="14"></i> 请先连接上游节点</p>
                        <p>字段选择节点需要从上游节点获取字段信息</p>
                    </div>
                `;
            }
            break;
            
        case 'field-rename':
            if (availableFields.length > 0) {
                const fieldMappings = node.config.fieldMappings || [];
                
                form = `
                    <div class="config-section">
                        <h4>字段重命名配置</h4>
                        <div class="field-rename-container">
                            <div class="field-rename-header">
                                <button type="button" id="addFieldMapping" class="btn btn-sm">添加映射</button>
                                <button type="button" id="clearAllMappings" class="btn btn-sm">清空所有</button>
                                <span class="mapping-count">已配置: <span id="mappingCount">${fieldMappings.length}</span> 个映射</span>
                            </div>
                            <div class="field-rename-list" id="fieldMappingList">
                                ${fieldMappings.map((mapping, index) => `
                                    <div class="field-mapping-item" data-index="${index}">
                                        <div class="mapping-row">
                                            <div class="original-field">
                                                <label>原字段名:</label>
                                                <select class="original-field-select" data-index="${index}">
                                                    <option value="">请选择字段</option>
                                                    ${availableFields.map(field => `
                                                        <option value="${field}" ${mapping.originalField === field ? 'selected' : ''}>${getColumnDisplayName(field)} (${field})</option>
                                                    `).join('')}
                                                </select>
                                            </div>
                                            <div class="new-field">
                                                <label>新字段名:</label>
                                                <input type="text" class="new-field-input" data-index="${index}" value="${mapping.newField || ''}" placeholder="输入新字段名">
                                            </div>
                                            <div class="mapping-actions">
                                                <button type="button" class="btn btn-sm btn-danger remove-mapping" data-index="${index}">删除</button>
                                            </div>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                            
                            <div class="config-field">
                                <label>未映射字段处理:</label>
                                <select id="config_unmappedFieldAction">
                                    <option value="keep" ${node.config.unmappedFieldAction === 'keep' ? 'selected' : ''}>保留原字段名</option>
                                    <option value="remove" ${node.config.unmappedFieldAction === 'remove' ? 'selected' : ''}>移除字段</option>
                                </select>
                            </div>
                        </div>
                    </div>
                `;
            } else {
                form = `
                    <div class="config-notice">
                        <p><i class="cw-icon" data-lucide="ShieldAlert" data-lucide-size="14"></i> 请先连接上游节点</p>
                        <p>字段重命名节点需要从上游节点获取字段信息</p>
                    </div>
                `;
            }
            break;
            
        case 'sort':
            if (availableFields.length > 0) {
                const sortRules = node.config.sortRules || [{ field: '', direction: 'asc' }];
                
                form = `
                    <div class="config-section">
                        <h4>排序配置</h4>
                        <div class="sort-container">
                            <div class="sort-header">
                                <button type="button" id="addSortRule" class="btn btn-sm">添加排序字段</button>
                                <button type="button" id="clearAllSortRules" class="btn btn-sm">清空所有</button>
                                <span class="sort-count">排序字段: <span id="sortRuleCount">${sortRules.length}</span> 个</span>
                            </div>
                            <div class="sort-rules-list" id="sortRulesList">
                                ${sortRules.map((rule, index) => `
                                    <div class="sort-rule-item" data-index="${index}">
                                        <div class="sort-rule-row">
                                            <div class="sort-field">
                                                <label>排序字段:</label>
                                                <select class="sort-field-select" data-index="${index}">
                                                    <option value="">请选择字段</option>
                                                    ${availableFields.map(field => `
                                                        <option value="${field}" ${rule.field === field ? 'selected' : ''}>${getColumnDisplayName(field)} (${field})</option>
                                                    `).join('')}
                                                </select>
                                            </div>
                                            <div class="sort-direction">
                                                <label>排序方向:</label>
                                                <select class="sort-direction-select" data-index="${index}">
                                                    <option value="asc" ${rule.direction === 'asc' ? 'selected' : ''}>升序 (A→Z, 1→9)</option>
                                                    <option value="desc" ${rule.direction === 'desc' ? 'selected' : ''}>降序 (Z→A, 9→1)</option>
                                                </select>
                                            </div>
                                            <div class="sort-priority">
                                                <label>优先级:</label>
                                                <span class="priority-display">${index + 1}</span>
                                            </div>
                                            <div class="sort-actions">
                                                <button type="button" class="btn btn-sm move-up" data-index="${index}" ${index === 0 ? 'disabled' : ''}>↑</button>
                                                <button type="button" class="btn btn-sm move-down" data-index="${index}" ${index === sortRules.length - 1 ? 'disabled' : ''}>↓</button>
                                                <button type="button" class="btn btn-sm btn-danger remove-sort-rule" data-index="${index}">删除</button>
                                            </div>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                            
                            <div class="config-field">
                                <label>空值处理:</label>
                                <select id="config_nullHandling">
                                    <option value="last" ${node.config.nullHandling === 'last' ? 'selected' : ''}>空值排在最后</option>
                                    <option value="first" ${node.config.nullHandling === 'first' ? 'selected' : ''}>空值排在最前</option>
                                </select>
                            </div>
                        </div>
                    </div>
                `;
            } else {
                form = `
                    <div class="config-notice">
                        <p><i class="cw-icon" data-lucide="ShieldAlert" data-lucide-size="14"></i> 请先连接上游节点</p>
                        <p>排序节点需要从上游节点获取字段信息</p>
                    </div>
                `;
            }
            break;
            
        case 'correlation':
            // 获取两个输入端口的上游节点
            const upstreamNodes1 = getUpstreamNodes(node.id, 1);
            const upstreamNodes2 = getUpstreamNodes(node.id, 2);
            
            const input1Node = upstreamNodes1.length > 0 ? upstreamNodes1[0].node : null;
            const input2Node = upstreamNodes2.length > 0 ? upstreamNodes2[0].node : null;
            
            if (input1Node && input2Node) {
                // 两个输入都已连接，显示字段选择
                const input1Fields = getNodeOutputFields(input1Node);
                const input2Fields = getNodeOutputFields(input2Node);
                
                const input1TableName = getTableDisplayName(input1Node.config?.table || 'unknown');
                const input2TableName = getTableDisplayName(input2Node.config?.table || 'unknown');
                
                form = `
                    <div class="config-section">
                        <h4>数据源1: ${input1TableName}</h4>
                        <div class="config-field">
                            <label>关联字段:</label>
                            ${generateFieldSelect('config_primaryField', node.config.primaryField, input1Fields, '选择关联字段')}
                        </div>
                    </div>
                    
                    <div class="config-section">
                        <h4>数据源2: ${input2TableName}</h4>
                        <div class="config-field">
                            <label>关联字段:</label>
                            ${generateFieldSelect('config_secondaryField', node.config.secondaryField, input2Fields, '选择关联字段')}
                        </div>
                    </div>
                    
                    <div class="config-section">
                        <h4>关联设置</h4>
                        <div class="config-field">
                            <label>关联类型:</label>
                            <select id="config_joinType">
                                <option value="inner" ${node.config.joinType === 'inner' ? 'selected' : ''}>内连接</option>
                                <option value="left" ${node.config.joinType === 'left' ? 'selected' : ''}>左连接</option>
                                <option value="right" ${node.config.joinType === 'right' ? 'selected' : ''}>右连接</option>
                                <option value="full" ${node.config.joinType === 'full' ? 'selected' : ''}>全连接</option>
                            </select>
                        </div>
                    </div>
                `;
            } else {
                // 显示连接提示
                const missingInputs = [];
                if (!input1Node) missingInputs.push('输入端口1');
                if (!input2Node) missingInputs.push('输入端口2');
                
                form = `
                    <div class="config-notice">
                        <p><i class="cw-icon" data-lucide="ShieldAlert" data-lucide-size="14"></i> 请连接两个数据源到关联节点</p>
                        <p>缺少连接: ${missingInputs.join('、')}</p>
                        <div class="connection-status">
                            <div class="input-status">
                                <span class="status-label">输入端口1:</span>
                                <span class="status-value ${input1Node ? 'connected' : 'disconnected'}">
                                    ${input1Node ? `已连接 (${getTableDisplayName(input1Node.config?.table || 'unknown')})` : '未连接'}
                                </span>
                            </div>
                            <div class="input-status">
                                <span class="status-label">输入端口2:</span>
                                <span class="status-value ${input2Node ? 'connected' : 'disconnected'}">
                                    ${input2Node ? `已连接 (${getTableDisplayName(input2Node.config?.table || 'unknown')})` : '未连接'}
                                </span>
                            </div>
                        </div>
                    </div>
                `;
            }
            break;
            
        case 'group-summary':
            if (availableFields.length > 0) {
                const groupFields = node.config.groupFields || [];
                const summaryFields = node.config.summaryFields || [];
                
                form = `
                    <div class="config-section">
                        <h4>分类汇总配置</h4>
                        
                        <!-- 分组字段选择 -->
                        <div class="config-subsection">
                            <h5>分组字段</h5>
                            <div class="group-fields-container">
                                <div class="field-selection-list">
                                    ${availableFields.map(field => {
                                        const isSelected = groupFields.includes(field);
                                        const displayName = getColumnDisplayName(field);
                                        return `
                                            <label class="field-checkbox">
                                                <input type="checkbox" name="groupFields" value="${field}" ${isSelected ? 'checked' : ''}>
                                                <span class="field-name">${displayName}</span>
                                                <span class="field-key">(${field})</span>
                                            </label>
                                        `;
                                    }).join('')}
                                </div>
                            </div>
                        </div>
                        
                        <!-- 汇总字段配置 -->
                        <div class="config-subsection">
                            <h5>汇总字段</h5>
                            <div class="summary-fields-container">
                                <div class="summary-header">
                                    <button type="button" id="addSummaryField" class="btn btn-sm">添加汇总字段</button>
                                    <button type="button" id="clearAllSummaryFields" class="btn btn-sm">清空所有</button>
                                    <span class="summary-count">已配置: <span id="summaryFieldCount">${summaryFields.length}</span> 个汇总</span>
                                </div>
                                <div class="summary-fields-list" id="summaryFieldsList">
                                    ${summaryFields.map((summary, index) => `
                                        <div class="summary-field-item" data-index="${index}">
                                            <div class="summary-row">
                                                <div class="summary-field">
                                                    <label>字段:</label>
                                                    <select class="summary-field-select" data-index="${index}">
                                                        <option value="">请选择字段</option>
                                                        ${availableFields.map(field => `
                                                            <option value="${field}" ${summary.field === field ? 'selected' : ''}>${getColumnDisplayName(field)} (${field})</option>
                                                        `).join('')}
                                                    </select>
                                                </div>
                                                <div class="summary-function">
                                                    <label>汇总函数:</label>
                                                    <select class="summary-function-select" data-index="${index}">
                                                        <option value="count" ${summary.function === 'count' ? 'selected' : ''}>计数 (COUNT)</option>
                                                        <option value="sum" ${summary.function === 'sum' ? 'selected' : ''}>求和 (SUM)</option>
                                                        <option value="avg" ${summary.function === 'avg' ? 'selected' : ''}>平均值 (AVG)</option>
                                                        <option value="max" ${summary.function === 'max' ? 'selected' : ''}>最大值 (MAX)</option>
                                                        <option value="min" ${summary.function === 'min' ? 'selected' : ''}>最小值 (MIN)</option>
                                                    </select>
                                                </div>
                                                <div class="summary-alias">
                                                    <label>别名:</label>
                                                    <input type="text" class="summary-alias-input" data-index="${index}" value="${summary.alias || ''}" placeholder="汇总字段别名">
                                                </div>
                                                <div class="summary-actions">
                                                    <button type="button" class="btn btn-sm btn-danger remove-summary-field" data-index="${index}">删除</button>
                                                </div>
                                            </div>
                                        </div>
                                    `).join('')}
                                </div>
                            </div>
                        </div>
                        
                        <!-- 其他选项 -->
                        <div class="config-field">
                            <label>包含空值分组:</label>
                            <select id="config_includeNullGroups">
                                <option value="true" ${node.config.includeNullGroups !== false ? 'selected' : ''}>是</option>
                                <option value="false" ${node.config.includeNullGroups === false ? 'selected' : ''}>否</option>
                            </select>
                        </div>
                        
                        <div class="config-field">
                            <label>结果排序:</label>
                            <select id="config_resultSort">
                                <option value="none" ${node.config.resultSort === 'none' ? 'selected' : ''}>不排序</option>
                                <option value="group_asc" ${node.config.resultSort === 'group_asc' ? 'selected' : ''}>按分组字段升序</option>
                                <option value="group_desc" ${node.config.resultSort === 'group_desc' ? 'selected' : ''}>按分组字段降序</option>
                                <option value="count_asc" ${node.config.resultSort === 'count_asc' ? 'selected' : ''}>按记录数升序</option>
                                <option value="count_desc" ${node.config.resultSort === 'count_desc' ? 'selected' : ''}>按记录数降序</option>
                            </select>
                        </div>
                    </div>
                `;
            } else {
                form = `
                    <div class="config-notice">
                        <p><i class="cw-icon" data-lucide="ShieldAlert" data-lucide-size="14"></i> 请先连接上游节点</p>
                        <p>分类汇总节点需要从上游节点获取字段信息</p>
                    </div>
                `;
            }
            break;
            
        case 'output':
            form = `
                <div class="config-section">
                    <h4>输出配置</h4>
                    
                    <div class="config-field">
                        <label>输出格式:</label>
                        <select id="config_outputFormat">
                            <option value="json" ${node.config.outputFormat === 'json' ? 'selected' : ''}>JSON格式</option>
                            <option value="csv" ${node.config.outputFormat === 'csv' ? 'selected' : ''}>CSV格式</option>
                            <option value="excel" ${node.config.outputFormat === 'excel' ? 'selected' : ''}>Excel格式</option>
                            <option value="txt" ${node.config.outputFormat === 'txt' ? 'selected' : ''}>文本格式</option>
                        </select>
                    </div>
                    
                    <div class="config-field">
                        <label>文件名:</label>
                        <input type="text" id="config_fileName" value="${node.config.fileName || 'analysis_result'}" placeholder="输入文件名（不含扩展名）">
                    </div>
                    
                    <div class="config-field">
                        <label>包含表头:</label>
                        <select id="config_includeHeader">
                            <option value="true" ${node.config.includeHeader !== false ? 'selected' : ''}>是</option>
                            <option value="false" ${node.config.includeHeader === false ? 'selected' : ''}>否</option>
                        </select>
                    </div>
                    
                    <div class="config-field">
                        <label>字符编码:</label>
                        <select id="config_encoding">
                            <option value="utf8" ${node.config.encoding === 'utf8' || !node.config.encoding ? 'selected' : ''}>UTF-8</option>
                            <option value="gbk" ${node.config.encoding === 'gbk' ? 'selected' : ''}>GBK</option>
                            <option value="ascii" ${node.config.encoding === 'ascii' ? 'selected' : ''}>ASCII</option>
                        </select>
                    </div>
                    
                    <div class="config-field csv-options" ${node.config.outputFormat === 'csv' ? '' : 'style="display: none;"'}>
                        <label>CSV分隔符:</label>
                        <select id="config_csvSeparator">
                            <option value="," ${node.config.csvSeparator === ',' || !node.config.csvSeparator ? 'selected' : ''}>逗号 (,)</option>
                            <option value=";" ${node.config.csvSeparator === ';' ? 'selected' : ''}>分号 (;)</option>
                            <option value="\\t" ${node.config.csvSeparator === '\\t' ? 'selected' : ''}>制表符 (Tab)</option>
                            <option value="|" ${node.config.csvSeparator === '|' ? 'selected' : ''}>竖线 (|)</option>
                        </select>
                    </div>
                    
                    <div class="config-field">
                        <label>自动下载:</label>
                        <select id="config_autoDownload">
                            <option value="true" ${node.config.autoDownload !== false ? 'selected' : ''}>执行时自动下载</option>
                            <option value="false" ${node.config.autoDownload === false ? 'selected' : ''}>仅显示结果</option>
                        </select>
                    </div>
                    
                    <div class="config-field">
                        <label>数据预览:</label>
                        <select id="config_showPreview">
                            <option value="true" ${node.config.showPreview !== false ? 'selected' : ''}>显示数据预览</option>
                            <option value="false" ${node.config.showPreview === false ? 'selected' : ''}>不显示预览</option>
                        </select>
                    </div>
                    
                    <div class="config-actions">
                        <button type="button" id="testExportBtn" class="btn btn-secondary">测试导出</button>
                        <button type="button" id="previewDataBtn" class="btn btn-secondary">预览数据</button>
                    </div>
                </div>
            `;
            break;
            
        default:
            form = '<p>此节点类型暂不支持配置</p>';
    }
    
    return `<div class="node-config-form">${form}</div>`;
}

function handlePortClick(nodeId, portType, inputNumber = 1) {
    console.log('Port clicked:', nodeId, portType, inputNumber, 'isConnecting:', window.isConnecting);
    
    if (!window.isConnecting) {
        // 开始连接
        if (portType === 'output') {
            window.isConnecting = true;
            window.connectionStart = { nodeId, portType };
            console.log('Started connection from:', nodeId);
            
            // 添加视觉反馈
            const outputPort = document.querySelector(`#${nodeId} .node-port.output`);
            if (outputPort) {
                outputPort.classList.add('is-port-active');
                outputPort.style.transform = 'scale(1.2)';
            }
        }
    } else {
        // 完成连接
        if (portType === 'input' && window.connectionStart.portType === 'output') {
            console.log('Creating connection:', window.connectionStart.nodeId, '->', nodeId, 'input:', inputNumber);
            createConnection(window.connectionStart.nodeId, nodeId, inputNumber);
            
            // 重置视觉反馈
            const outputPort = document.querySelector(`#${window.connectionStart.nodeId} .node-port.output`);
            if (outputPort) {
                outputPort.classList.remove('is-port-active');
                outputPort.style.transform = '';
            }
            
            window.isConnecting = false;
            window.connectionStart = null;
        } else {
            console.log('Invalid connection attempt:', portType, 'from', window.connectionStart?.portType);
        }
    }
}

function createConnection(fromNodeId, toNodeId, inputNumber = 1) {
    // 确保inputNumber是数字类型
    const inputPort = parseInt(inputNumber) || 1;
    console.log('Creating connection between:', fromNodeId, '->', toNodeId, 'input:', inputPort);
    
    // 检查是否已存在连接到同一个输入端口
    const existingConnection = window.workflowConnections.find(
        conn => conn.from === fromNodeId && conn.to === toNodeId && parseInt(conn.inputPort) === inputPort
    );
    
    if (existingConnection) {
        console.log('Connection already exists to this input port');
        return;
    }
    
    const connection = {
        id: `conn_${Date.now()}`,
        from: fromNodeId,
        to: toNodeId,
        inputPort: inputPort
    };
    
    console.log('Adding connection to array:', connection);
    window.workflowConnections.push(connection);
    console.log('Total connections:', window.workflowConnections.length);
    
    renderConnection(connection);
}

function renderConnection(connection) {
    console.log('Rendering connection:', connection);
    
    const canvas = document.getElementById('workflowCanvas');
    const fromNode = document.getElementById(connection.from);
    const toNode = document.getElementById(connection.to);
    
    console.log('Canvas:', canvas ? 'found' : 'not found');
    console.log('From node:', fromNode ? 'found' : 'not found');
    console.log('To node:', toNode ? 'found' : 'not found');
    
    if (!fromNode || !toNode) {
        console.error('Cannot render connection - missing nodes');
        return;
    }
    
    // 获取节点位置
    const fromRect = fromNode.getBoundingClientRect();
    const toRect = toNode.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    
    // 计算相对于画布的坐标
    const fromX = fromRect.right - canvasRect.left;
    const fromY = fromRect.top + fromRect.height / 2 - canvasRect.top;
    const toX = toRect.left - canvasRect.left;
    const toY = toRect.top + toRect.height / 2 - canvasRect.top;
    
    // 创建SVG连接线
    let svg = canvas.querySelector('.connections-svg');
    if (!svg) {
        svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', 'connections-svg');
        svg.style.position = 'absolute';
        svg.style.top = '0';
        svg.style.left = '0';
        svg.style.width = '100%';
        svg.style.height = '100%';
        svg.style.pointerEvents = 'none';
        svg.style.zIndex = '1';
        canvas.appendChild(svg);
    }
    
    // 创建连接线路径
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const midX = (fromX + toX) / 2;
    const pathData = `M ${fromX} ${fromY} C ${midX} ${fromY}, ${midX} ${toY}, ${toX} ${toY}`;
    
    path.setAttribute('d', pathData);
    path.setAttribute('class', 'connection-line');
    path.setAttribute('data-connection-id', connection.id);
    path.setAttribute('fill', 'none');
    path.style.cursor = 'pointer';
    path.style.pointerEvents = 'stroke';
    
    // 添加连线选中功能
    path.addEventListener('click', function(e) {
        e.stopPropagation();
        selectConnection(connection.id);
    });
    
    // 添加右键菜单功能
    path.addEventListener('contextmenu', function(e) {
        e.preventDefault();
        e.stopPropagation();
        showConnectionContextMenu(e, connection.id);
    });
    
    // 添加悬停效果
    path.addEventListener('mouseenter', function() {
        if (!path.classList.contains('selected')) {
            path.classList.add('is-hover');
        }
    });
    
    path.addEventListener('mouseleave', function() {
        if (!path.classList.contains('selected')) {
            path.classList.remove('is-hover');
        }
    });
    
    // 确保箭头标记存在
    if (!svg.querySelector('#arrowhead')) {
        const defs = svg.querySelector('defs') || svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'defs'));
        const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
        marker.setAttribute('id', 'arrowhead');
        marker.setAttribute('markerWidth', '10');
        marker.setAttribute('markerHeight', '7');
        marker.setAttribute('refX', '9');
        marker.setAttribute('refY', '3.5');
        marker.setAttribute('orient', 'auto');
        
        const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        polygon.setAttribute('points', '0 0, 10 3.5, 0 7');
        polygon.setAttribute('class', 'connection-arrow');
        
        marker.appendChild(polygon);
        defs.appendChild(marker);
    }
    
    path.setAttribute('marker-end', 'url(#arrowhead)');
    svg.appendChild(path);
    
    console.log(`连接线已绘制: ${connection.from} -> ${connection.to}`);
}

function updateAllConnections() {
    const canvas = document.getElementById('workflowCanvas');
    const svg = canvas.querySelector('.connections-svg');
    
    if (!svg) return;
    
    // 清除现有连接线
    svg.innerHTML = '';
    
    // 重新创建defs和箭头标记
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
    marker.setAttribute('id', 'arrowhead');
    marker.setAttribute('markerWidth', '10');
    marker.setAttribute('markerHeight', '7');
    marker.setAttribute('refX', '9');
    marker.setAttribute('refY', '3.5');
    marker.setAttribute('orient', 'auto');
    
    const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    polygon.setAttribute('points', '0 0, 10 3.5, 0 7');
    polygon.setAttribute('class', 'connection-arrow');
    
    marker.appendChild(polygon);
    defs.appendChild(marker);
    svg.appendChild(defs);
    
    // 重新绘制所有连接
    window.workflowConnections.forEach(connection => {
        renderConnection(connection);
    });
}

// 删除连接线函数
function deleteConnection(connectionId) {
    console.log('删除连接线:', connectionId);
    
    // 从连接数组中移除
    const connectionIndex = window.workflowConnections.findIndex(conn => conn.id === connectionId);
    if (connectionIndex === -1) {
        console.error('找不到要删除的连接:', connectionId);
        return;
    }
    
    const connection = window.workflowConnections[connectionIndex];
    console.log('删除连接:', connection);
    
    // 从数组中移除连接
    window.workflowConnections.splice(connectionIndex, 1);
    
    // 从DOM中移除连接线
    const canvas = document.getElementById('workflowCanvas');
    const svg = canvas.querySelector('.connections-svg');
    if (svg) {
        const pathElement = svg.querySelector(`[data-connection-id="${connectionId}"]`);
        if (pathElement) {
            pathElement.remove();
        }
    }
    
    // 更新相关节点的连接状态
    updateNodeConnectionStatus(connection.to);
    
    console.log('连接删除完成，剩余连接数:', window.workflowConnections.length);
}

// 选中连接线
function selectConnection(connectionId) {
    // 清除之前选中的连接
    clearSelectedConnection();
    
    // 选中当前连接
    const canvas = document.getElementById('workflowCanvas');
    const svg = canvas.querySelector('.connections-svg');
    if (svg) {
        const pathElement = svg.querySelector(`[data-connection-id="${connectionId}"]`);
        if (pathElement) {
            pathElement.classList.add('selected');
            
            window.selectedConnection = connectionId;
        }
    }
}

// 清除选中的连接
function clearSelectedConnection() {
    if (window.selectedConnection) {
        const canvas = document.getElementById('workflowCanvas');
        const svg = canvas.querySelector('.connections-svg');
        if (svg) {
            const pathElement = svg.querySelector(`[data-connection-id="${window.selectedConnection}"]`);
            if (pathElement) {
                pathElement.classList.remove('selected');
                
            }
        }
        window.selectedConnection = null;
    }
}

// 显示连线右键菜单
function showConnectionContextMenu(event, connectionId) {
    // 移除现有菜单
    const existingMenu = document.querySelector('.connection-context-menu');
    if (existingMenu) {
        existingMenu.remove();
    }
    
    // 创建右键菜单
    const menu = document.createElement('div');
    menu.className = 'connection-context-menu node-context-menu';
    menu.style.left = event.pageX + 'px';
    menu.style.top = event.pageY + 'px';
    
    // 删除连线选项
    const deleteItem = document.createElement('div');
    deleteItem.className = 'context-menu-item danger';
    deleteItem.innerHTML = '<span class="menu-icon"><i class="cw-icon" data-lucide="X" data-lucide-size="14"></i></span>删除连线';
    deleteItem.addEventListener('click', function() {
        if (confirm('确定要删除这条连接线吗？')) {
            deleteConnection(connectionId);
        }
        menu.remove();
    });
    
    menu.appendChild(deleteItem);
    document.body.appendChild(menu);
    refreshIcons();
    
    // 点击其他地方关闭菜单
    setTimeout(() => {
        document.addEventListener('click', function closeMenu() {
            menu.remove();
            document.removeEventListener('click', closeMenu);
        });
    }, 0);
}

// 更新节点连接状态
function updateNodeConnectionStatus(nodeId) {
    const node = window.workflowNodes.find(n => n.id === nodeId);
    if (!node) return;
    
    // 检查节点是否还有输入连接
    const hasInputConnections = window.workflowConnections.some(conn => conn.to === nodeId);
    
    // 更新节点的视觉状态
    const nodeElement = document.getElementById(nodeId);
    if (nodeElement) {
        if (hasInputConnections) {
            nodeElement.classList.remove('disconnected');
        } else {
            nodeElement.classList.add('disconnected');
        }
    }
}

function saveNodeConfiguration() {
    console.log('保存节点配置被调用，选中节点:', window.selectedNode);
    
    if (!window.selectedNode) {
        console.error('没有选中的节点');
        return;
    }
    
    const node = window.workflowNodes.find(n => n.id === window.selectedNode);
    if (!node) {
        console.error('找不到节点:', window.selectedNode);
        return;
    }
    
    console.log('找到节点:', node);
    
    // 收集配置数据
    const configData = {};
    
    // 特殊处理字段选择节点
    if (node.type === 'field-select') {
        // 获取选中的字段
        const selectedCheckboxes = document.querySelectorAll('input[name="selectedFields"]:checked');
        node.config.selectedFields = Array.from(selectedCheckboxes).map(cb => cb.value);
        
        // 获取字段排序选项
        const fieldOrderSelect = document.getElementById('config_fieldOrder');
        if (fieldOrderSelect) {
            node.config.fieldOrder = fieldOrderSelect.value;
        }
        
        console.log('字段选择节点配置:', node.config);
    } else if (node.type === 'field-rename') {
        // 获取字段映射配置
        const mappings = getCurrentFieldMappings();
        
        // 验证映射配置
        if (!validateMappings()) {
            alert('字段映射配置有误，请检查重复或空值');
            return;
        }
        
        // 过滤掉无效的映射
        const validMappings = mappings.filter(m => m.originalField && m.newField);
        node.config.fieldMappings = validMappings;
        
        // 获取未映射字段处理方式
        const unmappedActionSelect = document.getElementById('config_unmappedFieldAction');
        if (unmappedActionSelect) {
            node.config.unmappedFieldAction = unmappedActionSelect.value;
        }
        
        console.log('字段重命名节点配置:', node.config);
    } else if (node.type === 'group-summary') {
        // 获取分组字段配置
        const groupFieldCheckboxes = document.querySelectorAll('input[name="groupFields"]:checked');
        node.config.groupFields = Array.from(groupFieldCheckboxes).map(cb => cb.value);
        
        // 获取汇总字段配置
        const summaryFields = getCurrentSummaryFields();
        const validSummaryFields = summaryFields.filter(s => s.field && s.function);
        node.config.summaryFields = validSummaryFields;
        
        // 获取其他配置选项
        const includeNullGroupsSelect = document.getElementById('config_includeNullGroups');
        if (includeNullGroupsSelect) {
            node.config.includeNullGroups = includeNullGroupsSelect.value === 'true';
        }
        
        const resultSortSelect = document.getElementById('config_resultSort');
        if (resultSortSelect) {
            node.config.resultSort = resultSortSelect.value;
        }
        
        console.log('分类汇总节点配置:', node.config);
    } else if (node.type === 'output') {
        // 获取输出节点配置
        const config = getCurrentOutputConfig();
        Object.assign(node.config, config);
        
        console.log('输出节点配置:', node.config);
    } else {
        // 通用配置处理
        const configInputs = document.querySelectorAll('#nodeConfigContent input, #nodeConfigContent select');
        console.log('找到配置输入项:', configInputs.length);
        
        configInputs.forEach(input => {
            const key = input.id.replace('config_', '');
            const value = input.value;
            node.config[key] = value;
            configData[key] = value;
            console.log(`配置项 ${key}: ${value}`);
        });
    }
    
    console.log('节点配置已更新:', node.config);
    
    // 更新节点状态和显示
    updateNodeDisplay(window.selectedNode);
    
    const nodeElement = document.getElementById(window.selectedNode);
    if (nodeElement) {
        nodeElement.classList.add('success');
        console.log('节点状态已更新为已配置');
    } else {
        console.error('找不到节点DOM元素');
    }
    
    // 关闭配置模态框
    const modal = document.getElementById('nodeConfigModal');
    if (modal) {
        modal.style.display = 'none';
        console.log('配置模态框已关闭');
    } else {
        console.error('找不到配置模态框');
    }
    
    console.log('节点配置保存完成');
}

function updateNodeDisplay(nodeId) {
    const node = window.workflowNodes.find(n => n.id === nodeId);
    const nodeElement = document.getElementById(nodeId);
    
    if (!node || !nodeElement) {
        console.error('找不到节点或节点元素:', nodeId);
        return;
    }
    
    const statusElement = nodeElement.querySelector('.node-status');
    if (!statusElement) {
        console.error('找不到节点状态元素');
        return;
    }
    
    // 根据节点类型和配置更新显示
    switch (node.type) {
        case 'data-source':
            if (node.config.table) {
                const tableDisplayName = getTableDisplayName(node.config.table);
                statusElement.textContent = tableDisplayName;
                statusElement.style.fontWeight = 'bold';
                statusElement.classList.add('is-status-busy');
            } else {
                statusElement.textContent = '未配置';
            }
            break;
            
        case 'filter':
            if (node.config.field && node.config.operator && node.config.value) {
                statusElement.textContent = `${getColumnDisplayName(node.config.field)} ${getOperatorDisplayName(node.config.operator)} ${node.config.value}`;
            } else {
                statusElement.textContent = '未配置';
            }
            break;
            
        case 'field-select':
            if (node.config.selectedFields && node.config.selectedFields.length > 0) {
                statusElement.textContent = `已选择 ${node.config.selectedFields.length} 个字段`;
            } else {
                statusElement.textContent = '未配置';
            }
            break;
            
        case 'field-rename':
            if (node.config.fieldMappings && node.config.fieldMappings.length > 0) {
                statusElement.textContent = `${node.config.fieldMappings.length} 个字段映射`;
            } else {
                statusElement.textContent = '未配置';
            }
            break;
            
        case 'sort':
            if (node.config.sortRules && node.config.sortRules.length > 0) {
                const validRules = node.config.sortRules.filter(rule => rule.field);
                if (validRules.length > 0) {
                    statusElement.textContent = `按 ${validRules.length} 个字段排序`;
                } else {
                    statusElement.textContent = '未配置';
                }
            } else {
                statusElement.textContent = '未配置';
            }
            break;
            
        case 'correlation':
            if (node.config.primaryField && node.config.secondaryField) {
                statusElement.textContent = `关联: ${getColumnDisplayName(node.config.primaryField)} ↔ ${getColumnDisplayName(node.config.secondaryField)}`;
            } else {
                statusElement.textContent = '未配置';
            }
            break;
            
        case 'group-summary':
            const groupFields = node.config.groupFields || [];
            const summaryFields = node.config.summaryFields || [];
            
            if (groupFields.length > 0 && summaryFields.length > 0) {
                const validSummaryFields = summaryFields.filter(s => s.field && s.function);
                statusElement.textContent = `按 ${groupFields.length} 个字段分组，${validSummaryFields.length} 个汇总`;
            } else if (groupFields.length > 0) {
                statusElement.textContent = `已选择 ${groupFields.length} 个分组字段`;
            } else {
                statusElement.textContent = '未配置';
            }
            break;
            
        case 'output':
            if (node.config.outputFormat && node.config.fileName) {
                const formatName = getOutputFormatDisplayName(node.config.outputFormat);
                statusElement.textContent = `${formatName} - ${node.config.fileName}`;
            } else {
                statusElement.textContent = '未配置';
            }
            break;
            
        default:
            statusElement.textContent = '已配置';
            break;
    }
}

function getOperatorDisplayName(operator) {
    const operators = {
        'equals': '等于',
        'contains': '包含',
        'greater': '大于',
        'less': '小于'
    };
    return operators[operator] || operator;
}

function getOutputFormatDisplayName(format) {
    const formats = {
        'json': 'JSON格式',
        'csv': 'CSV格式',
        'excel': 'Excel格式',
        'txt': '文本格式'
    };
    return formats[format] || format;
}

function cancelNodeConfiguration() {
    document.getElementById('nodeConfigModal').style.display = 'none';
}

function executeWorkflow() {
    const results = document.getElementById('workflowOutput');
    results.innerHTML = '';
    
    // 按拓扑顺序执行节点
    const executionOrder = getExecutionOrder();
    
    if (executionOrder.length === 0) {
        results.innerHTML = '<div class="execution-log error">工作流为空或存在循环依赖</div>';
        return;
    }
    
    let currentData = null;
    
    executionOrder.forEach((nodeId, index) => {
        const node = window.workflowNodes.find(n => n.id === nodeId);
        const logDiv = document.createElement('div');
        logDiv.className = 'execution-log';
        
        try {
            currentData = executeNode(node, currentData);
            logDiv.classList.add('success');
            logDiv.textContent = `步骤 ${index + 1}: ${getNodeInfo(node.type).title} 执行成功 (${currentData ? currentData.length : 0} 条记录)`;
            
            // 更新节点状态
            const nodeElement = document.getElementById(nodeId);
            nodeElement.classList.remove('error');
            nodeElement.classList.add('success');
            
        } catch (error) {
            logDiv.classList.add('error');
            logDiv.textContent = `步骤 ${index + 1}: ${getNodeInfo(node.type).title} 执行失败 - ${error.message}`;
            
            // 更新节点状态
            const nodeElement = document.getElementById(nodeId);
            nodeElement.classList.remove('success');
            nodeElement.classList.add('error');
        }
        
        results.appendChild(logDiv);
    });
    
    // 显示最终结果
    if (currentData) {
        const resultDiv = document.createElement('div');
        resultDiv.innerHTML = '<h4>最终输出结果:</h4>';
        
        const table = document.createElement('table');
        table.className = 'correlation-table';
        
        if (currentData.length > 0) {
            // 创建表头
            const headerRow = document.createElement('tr');
            Object.keys(currentData[0]).forEach(key => {
                const th = document.createElement('th');
                th.textContent = getColumnDisplayName(key);
                headerRow.appendChild(th);
            });
            table.appendChild(headerRow);
            
            // 创建数据行
            currentData.slice(0, 10).forEach(row => { // 只显示前10行
                const tr = document.createElement('tr');
                Object.values(row).forEach(value => {
                    const td = document.createElement('td');
                    td.textContent = value;
                    tr.appendChild(td);
                });
                table.appendChild(tr);
            });
        }
        
        resultDiv.appendChild(table);
        results.appendChild(resultDiv);
    }
}

function getExecutionOrder() {
    // 简化版本：按创建顺序执行
    return window.workflowNodes.map(node => node.id);
}

// 字段匹配函数，支持模糊匹配
function matchFields(value1, value2) {
    if (!value1 || !value2) return false;
    
    // 精确匹配
    if (value1 === value2) return true;
    
    // 电话号码模糊匹配（去除格式差异）
    const cleanValue1 = String(value1).replace(/[\s\-\(\)\*]/g, '');
    const cleanValue2 = String(value2).replace(/[\s\-\(\)\*]/g, '');
    
    if (cleanValue1 === cleanValue2) return true;
    
    // 部分匹配（用于处理脱敏号码）
    if (cleanValue1.length > 4 && cleanValue2.length > 4) {
        const suffix1 = cleanValue1.slice(-4);
        const suffix2 = cleanValue2.slice(-4);
        const prefix1 = cleanValue1.slice(0, 4);
        const prefix2 = cleanValue2.slice(0, 4);
        
        return (suffix1 === suffix2 && prefix1 === prefix2);
    }
    
    return false;
}

// 为对象的所有属性添加前缀
function addPrefix(obj, prefix) {
    const result = {};
    Object.keys(obj).forEach(key => {
        result[prefix + key] = obj[key];
    });
    return result;
}

function executeNode(node, inputData) {
    switch (node.type) {
        case 'data-source':
            return mockData[node.config.table] || [];
            
        case 'filter':
            if (!inputData) throw new Error('缺少输入数据');
            return inputData.filter(row => {
                const fieldValue = row[node.config.field];
                const filterValue = node.config.value;
                
                switch (node.config.operator) {
                    case 'equals':
                        return fieldValue == filterValue;
                    case 'contains':
                        return fieldValue.toString().includes(filterValue);
                    case 'greater':
                        return parseFloat(fieldValue) > parseFloat(filterValue);
                    case 'less':
                        return parseFloat(fieldValue) < parseFloat(filterValue);
                    default:
                        return true;
                }
            });
            
        case 'field-select':
            if (!inputData) throw new Error('缺少输入数据');
            
            const selectedFields = node.config.selectedFields;
            if (!selectedFields || selectedFields.length === 0) {
                // 如果没有选择字段，返回所有字段
                return inputData;
            }
            
            // 只保留选择的字段
            return inputData.map(row => {
                const newRow = {};
                selectedFields.forEach(field => {
                    if (field in row) {
                        newRow[field] = row[field];
                    }
                });
                return newRow;
            });
            
        case 'field-rename':
            if (!inputData) throw new Error('缺少输入数据');
            
            const fieldMappings = node.config.fieldMappings || [];
            const unmappedFieldAction = node.config.unmappedFieldAction || 'keep';
            
            if (fieldMappings.length === 0) {
                // 如果没有配置映射，返回原始数据
                return inputData;
            }
            
            // 创建字段映射表
            const mappingMap = new Map();
            fieldMappings.forEach(mapping => {
                if (mapping.originalField && mapping.newField) {
                    mappingMap.set(mapping.originalField, mapping.newField);
                }
            });
            
            // 应用字段重命名
            return inputData.map(row => {
                const newRow = {};
                Object.keys(row).forEach(originalField => {
                    if (mappingMap.has(originalField)) {
                        // 使用新字段名
                        const newField = mappingMap.get(originalField);
                        newRow[newField] = row[originalField];
                    } else if (unmappedFieldAction === 'keep') {
                        // 保留原字段名
                        newRow[originalField] = row[originalField];
                    }
                    // 如果unmappedFieldAction === 'remove'，则不添加该字段
                });
                return newRow;
            });
            
        case 'correlation':
            // 新的双输入端口关联逻辑
            const upstreamNodes = getUpstreamNodes(node.id);
            if (upstreamNodes.length < 2) {
                throw new Error('关联节点需要两个输入数据源');
            }
            
            // 获取两个输入数据源
            const input1Node = upstreamNodes.find(n => n.inputPort === 1)?.node;
            const input2Node = upstreamNodes.find(n => n.inputPort === 2)?.node;
            
            if (!input1Node || !input2Node) {
                throw new Error('无法找到输入节点');
            }
            
            const input1Data = executeNode(input1Node);
            const input2Data = executeNode(input2Node);
            
            if (!input1Data || !input2Data) {
                throw new Error('无法获取输入数据');
            }
            
            const matches = [];
            const primaryField = node.config.primaryField;
            const secondaryField = node.config.secondaryField;
            const joinType = node.config.joinType || 'inner';
            
            console.log('执行关联分析:', {
                input1Count: input1Data.length,
                input2Count: input2Data.length,
                primaryField,
                secondaryField,
                joinType
            });
            
            // 执行关联逻辑
            if (joinType === 'inner' || joinType === 'left') {
                input1Data.forEach(row1 => {
                    const matchingRows = input2Data.filter(row2 => {
                        // 支持多字段匹配（如电话号码可能匹配 from_number 或 to_number）
                        return matchFields(row1[primaryField], row2[secondaryField]) ||
                               (secondaryField === 'from_number' && matchFields(row1[primaryField], row2['to_number'])) ||
                               (secondaryField === 'to_number' && matchFields(row1[primaryField], row2['from_number']));
                    });
                    
                    if (matchingRows.length > 0) {
                        matchingRows.forEach(row2 => {
                            matches.push({
                                ...row1,
                                ...addPrefix(row2, 'related_'),
                                _correlation_field: primaryField,
                                _correlation_value: row1[primaryField]
                            });
                        });
                    } else if (joinType === 'left') {
                        // 左连接：即使没有匹配也保留左表数据
                        matches.push({
                            ...row1,
                            _correlation_field: primaryField,
                            _correlation_value: row1[primaryField]
                        });
                    }
                });
            }
            
            console.log('关联结果数量:', matches.length);
            return matches;
            
        case 'sort':
            if (!inputData) throw new Error('缺少输入数据');
            
            const sortRules = node.config.sortRules || [];
            const nullHandling = node.config.nullHandling || 'last';
            
            if (sortRules.length === 0) {
                // 如果没有配置排序规则，返回原始数据
                return inputData;
            }
            
            // 创建数据副本进行排序
            const sortedData = [...inputData];
            
            // 执行多字段排序
            sortedData.sort((a, b) => {
                for (const rule of sortRules) {
                    if (!rule.field) continue;
                    
                    let aVal = a[rule.field];
                    let bVal = b[rule.field];
                    
                    // 处理空值
                    const aIsNull = aVal === null || aVal === undefined || aVal === '';
                    const bIsNull = bVal === null || bVal === undefined || bVal === '';
                    
                    if (aIsNull && bIsNull) continue;
                    if (aIsNull) return nullHandling === 'first' ? -1 : 1;
                    if (bIsNull) return nullHandling === 'first' ? 1 : -1;
                    
                    // 尝试转换为数字进行比较
                    const aNum = parseFloat(aVal);
                    const bNum = parseFloat(bVal);
                    
                    if (!isNaN(aNum) && !isNaN(bNum)) {
                        aVal = aNum;
                        bVal = bNum;
                    } else {
                        // 字符串比较，转换为小写
                        aVal = aVal.toString().toLowerCase();
                        bVal = bVal.toString().toLowerCase();
                    }
                    
                    let comparison = 0;
                    if (aVal < bVal) comparison = -1;
                    else if (aVal > bVal) comparison = 1;
                    
                    if (comparison !== 0) {
                        return rule.direction === 'desc' ? -comparison : comparison;
                    }
                }
                return 0;
            });
            
            return sortedData;
            
        case 'group-summary':
            if (!inputData) throw new Error('缺少输入数据');
            
            const groupFields = node.config.groupFields || [];
            const summaryFields = node.config.summaryFields || [];
            const includeNullGroups = node.config.includeNullGroups !== false;
            const resultSort = node.config.resultSort || 'none';
            
            if (groupFields.length === 0) {
                throw new Error('请至少选择一个分组字段');
            }
            
            if (summaryFields.length === 0) {
                throw new Error('请至少配置一个汇总字段');
            }
            
            // 按分组字段进行分组
            const groups = new Map();
            
            inputData.forEach(row => {
                // 创建分组键
                const groupKey = groupFields.map(field => {
                    const value = row[field];
                    return value === null || value === undefined ? '__NULL__' : String(value);
                }).join('|');
                
                // 检查是否包含空值分组
                const hasNull = groupFields.some(field => {
                    const value = row[field];
                    return value === null || value === undefined || value === '';
                });
                
                if (hasNull && !includeNullGroups) {
                    return; // 跳过包含空值的分组
                }
                
                if (!groups.has(groupKey)) {
                    groups.set(groupKey, []);
                }
                groups.get(groupKey).push(row);
            });
            
            // 计算汇总结果
            const results = [];
            
            groups.forEach((groupRows, groupKey) => {
                const result = {};
                
                // 添加分组字段值
                const groupValues = groupKey.split('|');
                groupFields.forEach((field, index) => {
                    const value = groupValues[index];
                    result[field] = value === '__NULL__' ? null : value;
                });
                
                // 计算汇总字段
                summaryFields.forEach(summary => {
                    if (!summary.field || !summary.function) return;
                    
                    const fieldName = summary.alias || `${summary.function}_${summary.field}`;
                    const values = groupRows.map(row => row[summary.field]).filter(v => v !== null && v !== undefined && v !== '');
                    
                    let result_value = null;
                    
                    switch (summary.function) {
                        case 'count':
                            result_value = groupRows.length;
                            break;
                        case 'sum':
                            result_value = values.reduce((sum, val) => sum + parseFloat(val || 0), 0);
                            break;
                        case 'avg':
                            if (values.length > 0) {
                                result_value = values.reduce((sum, val) => sum + parseFloat(val || 0), 0) / values.length;
                            }
                            break;
                        case 'max':
                            if (values.length > 0) {
                                result_value = Math.max(...values.map(v => parseFloat(v)));
                            }
                            break;
                        case 'min':
                            if (values.length > 0) {
                                result_value = Math.min(...values.map(v => parseFloat(v)));
                            }
                            break;
                    }
                    
                    result[fieldName] = result_value;
                });
                
                results.push(result);
            });
            
            // 结果排序
            if (resultSort !== 'none') {
                results.sort((a, b) => {
                    switch (resultSort) {
                        case 'group_asc':
                            return groupFields.map(field => String(a[field] || '')).join('|')
                                .localeCompare(groupFields.map(field => String(b[field] || '')).join('|'));
                        case 'group_desc':
                            return groupFields.map(field => String(b[field] || '')).join('|')
                                .localeCompare(groupFields.map(field => String(a[field] || '')).join('|'));
                        case 'count_asc':
                            const aCount = summaryFields.find(s => s.function === 'count');
                            const bCount = summaryFields.find(s => s.function === 'count');
                            if (aCount && bCount) {
                                const aCountField = aCount.alias || `count_${aCount.field}`;
                                const bCountField = bCount.alias || `count_${bCount.field}`;
                                return (a[aCountField] || 0) - (b[bCountField] || 0);
                            }
                            return 0;
                        case 'count_desc':
                            const aCountDesc = summaryFields.find(s => s.function === 'count');
                            const bCountDesc = summaryFields.find(s => s.function === 'count');
                            if (aCountDesc && bCountDesc) {
                                const aCountFieldDesc = aCountDesc.alias || `count_${aCountDesc.field}`;
                                const bCountFieldDesc = bCountDesc.alias || `count_${bCountDesc.field}`;
                                return (b[bCountFieldDesc] || 0) - (a[aCountFieldDesc] || 0);
                            }
                            return 0;
                        default:
                            return 0;
                    }
                });
            }
            
            return results;
            
        case 'output':
            if (!inputData) throw new Error('缺少输入数据');
            
            // 如果配置了自动下载，则执行导出
            if (node.config.autoDownload !== false && node.config.outputFormat && node.config.fileName) {
                try {
                    exportData(inputData, node.config);
                } catch (error) {
                    console.error('自动导出失败:', error);
                }
            }
            
            return inputData;
            
        default:
            throw new Error(`不支持的节点类型: ${node.type}`);
    }
}

function clearWorkflow() {
    window.workflowNodes = [];
    window.workflowConnections = [];
    window.nodeIdCounter = 0;
    window.selectedNode = null;
    
    const canvas = document.getElementById('workflowCanvas');
    canvas.innerHTML = '<div class="canvas-hint">拖拽左侧节点到此处构建分析工作流</div>';
    
    document.getElementById('workflowOutput').innerHTML = '';
}

function saveWorkflow() {
    const workflow = {
        nodes: workflowNodes,
        connections: workflowConnections
    };
    
    const dataStr = JSON.stringify(workflow, null, 2);
    const dataBlob = new Blob([dataStr], {type: 'application/json'});
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = 'workflow.json';
    link.click();
}

// 节点拖拽功能
function setupNodeDragging(nodeElement, node) {
    let isDragging = false;
    let dragOffset = { x: 0, y: 0 };
    let startPos = { x: 0, y: 0 };
    
    nodeElement.addEventListener('mousedown', function(e) {
        // 只在节点主体上响应拖拽，不在端口上
        if (e.target.classList.contains('node-port')) {
            return;
        }
        
        isDragging = true;
        
        const rect = nodeElement.getBoundingClientRect();
        const canvasRect = document.getElementById('workflowCanvas').getBoundingClientRect();
        
        dragOffset.x = e.clientX - rect.left;
        dragOffset.y = e.clientY - rect.top;
        startPos.x = e.clientX;
        startPos.y = e.clientY;
        
        // 添加拖拽样式
        nodeElement.style.cursor = 'grabbing';
        nodeElement.style.zIndex = '1000';
        nodeElement.style.opacity = '0.8';
        
        // 阻止文本选择
        e.preventDefault();
        
        console.log('Started dragging node:', node.id);
    });
    
    document.addEventListener('mousemove', function(e) {
        if (!isDragging) return;
        
        const canvas = document.getElementById('workflowCanvas');
        const canvasRect = canvas.getBoundingClientRect();
        
        // 计算新位置
        const newX = e.clientX - canvasRect.left - dragOffset.x;
        const newY = e.clientY - canvasRect.top - dragOffset.y;
        
        // 边界检查
        const maxX = canvasRect.width - nodeElement.offsetWidth;
        const maxY = canvasRect.height - nodeElement.offsetHeight;
        
        const constrainedX = Math.max(0, Math.min(newX, maxX));
        const constrainedY = Math.max(0, Math.min(newY, maxY));
        
        // 更新位置
        nodeElement.style.left = constrainedX + 'px';
        nodeElement.style.top = constrainedY + 'px';
        
        // 更新节点数据
        node.x = constrainedX;
        node.y = constrainedY;
        
        // 更新所有连接线
        updateAllConnections();
    });
    
    document.addEventListener('mouseup', function(e) {
        if (!isDragging) return;
        
        isDragging = false;
        
        // 恢复样式
        nodeElement.style.cursor = 'move';
        nodeElement.style.zIndex = '';
        nodeElement.style.opacity = '';
        
        // 检查是否真的移动了
        const moved = Math.abs(e.clientX - startPos.x) > 5 || Math.abs(e.clientY - startPos.y) > 5;
        
        if (moved) {
            console.log('Node moved to:', node.x, node.y);
        }
    });
}

// 节点右键菜单功能
function setupNodeContextMenu(nodeElement, node) {
    nodeElement.addEventListener('contextmenu', function(e) {
        e.preventDefault();
        e.stopPropagation();
        
        // 移除已存在的菜单
        const existingMenu = document.querySelector('.node-context-menu');
        if (existingMenu) {
            existingMenu.remove();
        }
        
        // 创建右键菜单
        const menu = document.createElement('div');
        menu.className = 'node-context-menu';
        menu.innerHTML = `
            <div class="context-menu-item" data-action="configure">
                <span class="menu-icon"><i class="cw-icon" data-lucide="Settings" data-lucide-size="14"></i></span>
                <span>配置节点</span>
            </div>
            <div class="context-menu-item" data-action="duplicate">
                <span class="menu-icon"><i class="cw-icon" data-lucide="Layers" data-lucide-size="14"></i></span>
                <span>复制节点</span>
            </div>
            <div class="context-menu-separator"></div>
            <div class="context-menu-item danger" data-action="delete">
                <span class="menu-icon"><i class="cw-icon" data-lucide="X" data-lucide-size="14"></i></span>
                <span>删除节点</span>
            </div>
        `;
        
        // 定位菜单
        menu.style.left = e.pageX + 'px';
        menu.style.top = e.pageY + 'px';
        
        document.body.appendChild(menu);
        refreshIcons();
        
        // 菜单项点击事件
        menu.addEventListener('click', function(e) {
            const action = e.target.closest('.context-menu-item')?.dataset.action;
            
            switch (action) {
                case 'configure':
                    configureNode(node.id);
                    break;
                case 'duplicate':
                    duplicateNode(node);
                    break;
                case 'delete':
                    deleteNode(node.id);
                    break;
            }
            
            menu.remove();
        });
        
        // 点击其他地方关闭菜单
        setTimeout(() => {
            document.addEventListener('click', function closeMenu() {
                menu.remove();
                document.removeEventListener('click', closeMenu);
            });
        }, 10);
    });
}

// 删除节点功能
function deleteNode(nodeId) {
    if (!window.workflowNodes) return;
    
    // 确认删除
    if (!confirm('确定要删除这个节点吗？')) {
        return;
    }
    
    // 从数组中移除节点
    const nodeIndex = window.workflowNodes.findIndex(n => n.id === nodeId);
    if (nodeIndex !== -1) {
        window.workflowNodes.splice(nodeIndex, 1);
    }
    
    // 移除相关连接
    if (window.workflowConnections) {
        window.workflowConnections = window.workflowConnections.filter(
            conn => conn.from !== nodeId && conn.to !== nodeId
        );
    }
    
    // 从DOM中移除节点
    const nodeElement = document.getElementById(nodeId);
    if (nodeElement) {
        nodeElement.remove();
    }
    
    // 清除选择状态
    if (window.selectedNode === nodeId) {
        window.selectedNode = null;
    }
    
    // 更新所有连接线显示
    updateAllConnections();
    
    console.log('Node deleted:', nodeId);
    console.log('Remaining connections:', window.workflowConnections.length);
}

// 复制节点功能
function duplicateNode(originalNode) {
    const canvas = document.getElementById('workflowCanvas');
    const rect = canvas.getBoundingClientRect();
    
    // 在原节点旁边创建副本
    const newX = originalNode.x + 30;
    const newY = originalNode.y + 30;
    
    createWorkflowNode(originalNode.type, newX, newY);
    
    console.log('Node duplicated');
}

// 键盘删除功能
function setupKeyboardShortcuts() {
    console.log('Setting up keyboard shortcuts');
    
    document.addEventListener('keydown', function(e) {
        console.log('Key pressed:', e.key, 'Selected node:', window.selectedNode);
        
        // 只在工作流设计器显示时响应
        const designer = document.getElementById('workflowDesigner');
        if (!designer || designer.style.display === 'none') {
            console.log('Designer not visible, ignoring key');
            return;
        }
        
        // Delete 或 Backspace 键删除选中的节点或连线
        if (e.key === 'Delete' || e.key === 'Backspace') {
            e.preventDefault();
            
            if (window.selectedConnection) {
                console.log('Deleting selected connection:', window.selectedConnection);
                if (confirm('确定要删除选中的连接线吗？')) {
                    deleteConnection(window.selectedConnection);
                }
            } else if (window.selectedNode) {
                console.log('Deleting selected node:', window.selectedNode);
                deleteNode(window.selectedNode);
            }
        }
        
        // Escape 键取消选择
        if (e.key === 'Escape') {
            console.log('Escaping selection');
            
            // 清除选中的连线
            if (window.selectedConnection) {
                clearSelectedConnection();
            }
            
            // 清除选中的节点
            if (window.selectedNode) {
                const nodeElement = document.getElementById(window.selectedNode);
                if (nodeElement) {
                    nodeElement.classList.remove('selected');
                }
                window.selectedNode = null;
            }
        }
    });
}

// 在工作流设计器打开时初始化键盘快捷键
function initializeKeyboardShortcuts() {
    if (!window.keyboardShortcutsInitialized) {
        setupKeyboardShortcuts();
        window.keyboardShortcutsInitialized = true;
    }
}

// ==================== 案例集合管理功能 ====================

// 初始化案例集合
function initializeCaseCollections() {
    renderCollectionTabs();
    renderCasesInCollection(currentActiveCollection);
    updateActiveCaseInfo();
}

// 渲染集合标签
function renderCollectionTabs() {
    const tabsContainer = document.getElementById('collectionsTabs');
    const collections = getAllCaseCollections();
    
    tabsContainer.innerHTML = collections.map(collection => `
        <div class="collection-tab ${collection.id === currentActiveCollection ? 'active' : ''}" 
             onclick="selectCollection('${collection.id}')">
            <span class="collection-icon">${iconMarkup(collection.icon, 18)}</span>
            <span class="collection-name">${collection.name}</span>
        </div>
    `).join('');
    refreshIcons();
}

// 选择集合
function selectCollection(collectionId) {
    currentActiveCollection = collectionId;
    renderCollectionTabs();
    renderCasesInCollection(collectionId);
}

// 渲染集合中的案例
function renderCasesInCollection(collectionId) {
    const casesContainer = document.getElementById('casesInCollection');
    const cases = getCasesByCollection(collectionId);
    
    if (cases.length === 0) {
        casesContainer.innerHTML = `
            <div class="cases-empty">
                <p>该集合中暂无案例</p>
            </div>
        `;
        return;
    }
    
    casesContainer.innerHTML = cases.map(caseData => {
        const stats = getCaseStats(caseData.id);
        const isActive = caseData.id === currentActiveCase;
        
        return `
            <div class="case-card-mini ${isActive ? 'active' : ''}" 
                 onclick="previewCase('${caseData.id}')">
                <div class="case-mini-title">${caseData.title}</div>
                <div class="case-mini-description">${caseData.description.substring(0, 80)}...</div>
                <div class="case-mini-stats">
                    <div class="case-mini-stat">
                        <span>${lucideIcon("Activity", 14)} ${stats.dataSourceCount}类数据源</span>
                    </div>
                    <div class="case-mini-stat">
                        <span>${lucideIcon("List", 14)} ${stats.totalRecords}条记录</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// 选择案例
function selectCase(caseId) {
    currentActiveCase = caseId;
    
    // 切换案例数据
    const caseData = switchCase(caseId);
    
    // 保存到localStorage
    saveCurrentCase();
    
    // 更新界面
    updateActiveCaseInfo();
    renderCasesInCollection(currentActiveCollection);
    
    // 重新渲染数据源按钮
    renderDataSources();
    
    // 加载第一个可用的数据表
    if (caseData.dataSources && caseData.dataSources.length > 0) {
        const firstDataSource = caseData.dataSources[0].name;
        loadTable(firstDataSource);
    }
    
    // 隐藏案例集合选择器
    hideCaseCollections();
    
    console.log(`已切换到案例: ${caseData.title}`);
}

// 更新当前激活案例信息
function updateActiveCaseInfo() {
    const caseData = getCaseData(currentActiveCase);
    
    document.getElementById('activeCaseTitle').textContent = `案例背景：${caseData.title}`;
    document.getElementById('activeCaseDescription').textContent = caseData.description;
    
    // 更新分析目标
    const objectivesList = document.getElementById('objectivesList');
    objectivesList.innerHTML = caseData.objectives.map(objective => 
        `<li>${objective}</li>`
    ).join('');
}

// 切换案例集合显示/隐藏
function toggleCaseCollections() {
    const collectionsSection = document.getElementById('caseCollectionsSection');
    const isVisible = collectionsSection.classList.contains('show');
    
    if (isVisible) {
        hideCaseCollections();
    } else {
        showCaseCollections();
    }
}

// 显示案例集合选择器
function showCaseCollections() {
    const collectionsSection = document.getElementById('caseCollectionsSection');
    collectionsSection.classList.add('show');
    
    // 确保显示当前案例所在的集合
    const caseCollections = getCaseCollectionsByCase(currentActiveCase);
    if (caseCollections.length > 0) {
        selectCollection(caseCollections[0].id);
    }
}

// 隐藏案例集合选择器
function hideCaseCollections() {
    const collectionsSection = document.getElementById('caseCollectionsSection');
    collectionsSection.classList.remove('show');
}





// 保存当前案例到localStorage
function saveCurrentCase() {
    localStorage.setItem('selectedCase', currentActiveCase);
}

// 预览案例函数
function previewCase(caseId) {
    console.log(`预览案例: ${caseId}`);
    
    // 检查案例是否存在
    const caseData = getCaseData(caseId);
    if (!caseData) {
        console.error(`案例 ${caseId} 不存在`);
        return;
    }
    
    // 切换到指定案例
    const switchedCaseData = switchCase(caseId);
    if (switchedCaseData) {
        currentActiveCase = caseId;
        
        // 更新界面
        updateActiveCaseInfo();
        initializeDataSources();
        
        // 保存当前案例
        saveCurrentCase();
        
        console.log(`[OK] 成功切换到案例: ${switchedCaseData.title}`);
    }
    
    // 隐藏案例集合选择器
    hideCaseCollections();
}

