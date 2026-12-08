// 案例集合管理系统
const caseCollections = {
    // 数据基本操作练习集
	data_maniplation: {
        id: 'data_maniplation',
        name: '数据基本操作练习集',
        description: '练习对数据的基本操作',
        icon: '🔄',
        difficulty: 'low',
        cases: ['case6']  // 国际毒品走私
    },
	
	// 经济犯罪案例集
    economic_crimes: {
        id: 'economic_crimes',
        name: '经济犯罪案例集',
        description: '涉及金融诈骗、洗钱、贪腐等经济犯罪的案例集合',
        icon: '💰',
        difficulty: 'medium',
        cases: ['case1', 'case4', 'case5']  // 网络诈骗、虚拟货币洗钱、保险诈骗
    },
    
    // 企业调查案例集
    corporate_investigation: {
        id: 'corporate_investigation',
        name: '企业调查案例集',
        description: '企业内部调查、商业间谍、知识产权等企业相关案例',
        icon: '🏢',
        difficulty: 'medium',
        cases: ['case2']  // 企业内部贪腐
    },
    
    // 国际犯罪案例集
    international_crimes: {
        id: 'international_crimes',
        name: '国际犯罪案例集',
        description: '跨国犯罪、走私、恐怖主义等国际性犯罪案例',
        icon: '🌍',
        difficulty: 'high',
        cases: ['case3']  // 国际毒品走私
    },
	
    
    // 综合案例集
    comprehensive_cases: {
        id: 'comprehensive_cases',
        name: '综合案例集',
        description: '包含各类犯罪的综合性案例，适合全面练习',
        icon: '🎯',
        difficulty: 'mixed',
        cases: ['case1', 'case2', 'case3', 'case4', 'case5']  // 所有案例
    }
};

// 案例数据库
const casesData = {
    // 案例1：网络诈骗平台分析
    case1: {
        id: 'case1',
        title: '虚假投资平台网络诈骗案',
        description: '某跨国网络诈骗集团通过虚假投资平台进行诈骗活动。需要分析网站数据、用户行为、资金流向等多维度信息。',
        objectives: [
            '识别虚假投资平台的运营模式',
            '分析受害者投资行为和损失规模',
            '追踪诈骗资金的流向和洗钱路径',
            '发现诈骗团伙的组织架构和分工'
        ],
        dataSources: [
            { name: 'websites', label: '网站信息', icon: '🌐', description: '诈骗网站的域名、服务器、技术信息' },
            { name: 'victims', label: '受害者档案', icon: '👥', description: '受害者基本信息和被骗经历' },
            { name: 'investments', label: '投资记录', icon: '💰', description: '虚假投资的金额、时间、方式' },
            { name: 'transfers', label: '资金转移', icon: '🔄', description: '诈骗资金的转移和洗钱轨迹' },
            { name: 'operators', label: '运营人员', icon: '🎭', description: '诈骗团伙成员和角色分工' }
        ],
        websites: [
            { id: 'W001', domain: 'goldtrade-pro.com', server_ip: '185.243.115.89', country: '荷兰', status: '活跃', created_date: '2023-12-01', ssl_cert: '有效', registrar: 'Namecheap' },
            { id: 'W002', domain: 'crypto-invest-global.net', server_ip: '104.21.45.78', country: '美国', status: '已关闭', created_date: '2023-11-15', ssl_cert: '过期', registrar: 'GoDaddy' },
            { id: 'W003', domain: 'fx-trading-elite.org', server_ip: '172.67.134.23', country: '新加坡', status: '活跃', created_date: '2024-01-05', ssl_cert: '有效', registrar: '阿里云' },
            { id: 'W004', domain: 'investment-paradise.biz', server_ip: '198.54.117.200', country: '加拿大', status: '监控中', created_date: '2023-10-20', ssl_cert: '有效', registrar: 'Cloudflare' }
        ],
        victims: [
            { id: 'V001', name: '李女士', age: 45, location: '上海', profession: '会计师', loss_amount: 280000, investment_period: '3个月', contact_method: '微信群', report_date: '2024-01-18' },
            { id: 'V002', name: '王先生', age: 52, location: '北京', profession: '退休教师', loss_amount: 150000, investment_period: '2个月', contact_method: '电话', report_date: '2024-01-20' },
            { id: 'V003', name: '陈女士', age: 38, location: '深圳', profession: '企业主', loss_amount: 500000, investment_period: '4个月', contact_method: 'QQ群', report_date: '2024-01-15' },
            { id: 'V004', name: '张先生', age: 29, location: '广州', profession: 'IT工程师', loss_amount: 80000, investment_period: '1个月', contact_method: '网站客服', report_date: '2024-01-22' }
        ],
        investments: [
            { id: 'I001', victim_id: 'V001', website_id: 'W001', amount: 50000, date: '2023-12-15', product: '黄金期货', promised_return: '15%/月', actual_return: 0 },
            { id: 'I002', victim_id: 'V002', website_id: 'W002', amount: 30000, date: '2023-12-20', product: '比特币挖矿', promised_return: '20%/月', actual_return: 0 },
            { id: 'I003', victim_id: 'V003', website_id: 'W001', amount: 100000, date: '2024-01-08', product: '外汇交易', promised_return: '12%/月', actual_return: 0 },
            { id: 'I004', victim_id: 'V004', website_id: 'W003', amount: 25000, date: '2024-01-10', product: '股票配资', promised_return: '18%/月', actual_return: 0 }
        ],
        transfers: [
            { id: 'T001', from_account: '受害者账户', to_account: 'ACC-HK-001', amount: 280000, currency: 'CNY', date: '2024-01-15', method: '银行转账', status: '已转出' },
            { id: 'T002', from_account: 'ACC-HK-001', to_account: 'ACC-SG-002', amount: 40000, currency: 'USD', date: '2024-01-16', method: '跨境汇款', status: '已转出' },
            { id: 'T003', from_account: 'ACC-SG-002', to_account: 'CRYPTO-WALLET-001', amount: 35000, currency: 'USD', date: '2024-01-17', method: '加密货币', status: '已转换' },
            { id: 'T004', from_account: 'CRYPTO-WALLET-001', to_account: 'UNKNOWN', amount: 30000, currency: 'BTC', date: '2024-01-18', method: '混币服务', status: '追踪困难' }
        ],
        operators: [
            { id: 'O001', name: '张伟', role: '技术总监', location: '深圳', responsibility: '网站开发维护', risk_level: '高', last_activity: '2024-01-20' },
            { id: 'O002', name: 'John Smith', role: '资金管理', location: '香港', responsibility: '资金转移洗钱', risk_level: '极高', last_activity: '2024-01-19' },
            { id: 'O003', name: '李明', role: '客服主管', location: '马来西亚', responsibility: '受害者沟通', risk_level: '中', last_activity: '2024-01-21' },
            { id: 'O004', name: 'Maria Garcia', role: '推广经理', location: '菲律宾', responsibility: '网络推广引流', risk_level: '中', last_activity: '2024-01-18' }
        ]
    },

    // 案例2：企业采购腐败案
    case2: {
        id: 'case2',
        title: '大型国企采购腐败调查',
        description: '某大型国有企业采购部门存在系统性腐败，涉及多个供应商和内部人员。需要分析采购流程、人员关系、财务异常等。',
        objectives: [
            '识别采购流程中的违规操作',
            '分析供应商与内部人员的利益关系',
            '追踪回扣资金的流向和隐藏方式',
            '评估腐败行为对企业的经济损失'
        ],
        dataSources: [
            { name: 'employees', label: '员工档案', icon: '👔', description: '企业内部员工信息和职责' },
            { name: 'suppliers', label: '供应商信息', icon: '🏭', description: '合作供应商的资质和历史' },
            { name: 'contracts', label: '采购合同', icon: '📋', description: '采购合同的条款和执行情况' },
            { name: 'payments', label: '付款记录', icon: '💳', description: '企业对外付款的详细记录' },
            { name: 'meetings', label: '会议记录', icon: '🤝', description: '采购相关会议和决策过程' },
            { name: 'audits', label: '审计发现', icon: '🔍', description: '内部审计发现的异常情况' }
        ],
        employees: [
            { id: 'E001', name: '陈总监', department: '采购部', position: '采购总监', tenure: '8年', salary: 180000, access_level: '高级', last_promotion: '2021-03-15' },
            { id: 'E002', name: '刘经理', department: '采购部', position: '采购经理', tenure: '5年', salary: 120000, access_level: '中级', last_promotion: '2022-06-01' },
            { id: 'E003', name: '张主管', department: '财务部', position: '财务主管', tenure: '3年', salary: 95000, access_level: '中级', last_promotion: '2023-01-10' },
            { id: 'E004', name: '王审计', department: '审计部', position: '内审专员', tenure: '2年', salary: 85000, access_level: '普通', last_promotion: '2023-08-15' }
        ],
        suppliers: [
            { id: 'S001', company: '华强建材有限公司', contact: '王老板', business_type: '建筑材料', cooperation_years: 4, total_contracts: 15, credit_rating: 'A', location: '深圳' },
            { id: 'S002', company: '东方设备制造厂', contact: '李总', business_type: '机械设备', cooperation_years: 6, total_contracts: 22, credit_rating: 'B+', location: '杭州' },
            { id: 'S003', company: '绿色环保科技', contact: '赵董', business_type: '环保设备', cooperation_years: 2, total_contracts: 8, credit_rating: 'A-', location: '苏州' },
            { id: 'S004', company: '智能系统集成商', contact: '孙经理', business_type: 'IT系统', cooperation_years: 3, total_contracts: 12, credit_rating: 'B', location: '北京' }
        ],
        contracts: [
            { id: 'C001', supplier_id: 'S001', amount: 2800000, product: '办公楼装修材料', signed_date: '2024-01-10', delivery_date: '2024-03-15', status: '执行中', approver: 'E001' },
            { id: 'C002', supplier_id: 'S002', amount: 1500000, product: '生产线设备', signed_date: '2024-01-05', delivery_date: '2024-02-28', status: '已完成', approver: 'E002' },
            { id: 'C003', supplier_id: 'S003', amount: 980000, product: '废水处理系统', signed_date: '2023-12-20', delivery_date: '2024-01-30', status: '延期', approver: 'E001' },
            { id: 'C004', supplier_id: 'S004', amount: 650000, product: 'ERP系统升级', signed_date: '2024-01-15', delivery_date: '2024-04-01', status: '执行中', approver: 'E002' }
        ],
        payments: [
            { id: 'P001', contract_id: 'C001', amount: 1400000, payment_date: '2024-01-20', payment_type: '预付款', approver: 'E003', bank_ref: 'TXN20240120001' },
            { id: 'P002', contract_id: 'C002', amount: 1500000, payment_date: '2024-01-25', payment_type: '全额付款', approver: 'E003', bank_ref: 'TXN20240125002' },
            { id: 'P003', contract_id: 'C003', amount: 490000, payment_date: '2024-01-12', payment_type: '首付款', approver: 'E003', bank_ref: 'TXN20240112003' },
            { id: 'P004', contract_id: 'C004', amount: 325000, payment_date: '2024-01-18', payment_type: '预付款', approver: 'E003', bank_ref: 'TXN20240118004' }
        ],
        meetings: [
            { id: 'M001', date: '2024-01-08', participants: ['E001', 'E002', 'S001'], topic: '装修材料采购讨论', location: '会议室A', duration: 120, decision: '确定供应商和价格' },
            { id: 'M002', date: '2024-01-03', participants: ['E002', 'S002'], topic: '设备采购技术交流', location: '会议室B', duration: 90, decision: '技术方案确认' },
            { id: 'M003', date: '2023-12-18', participants: ['E001', 'S003'], topic: '环保设备选型', location: '会议室C', duration: 150, decision: '产品规格敲定' },
            { id: 'M004', date: '2024-01-12', participants: ['E002', 'S004'], topic: 'IT系统需求确认', location: '会议室A', duration: 105, decision: '功能需求明确' }
        ],
        audits: [
            { id: 'A001', audit_date: '2024-01-22', auditor: 'E004', finding: '装修材料价格高于市场价15%', severity: '中等', status: '待整改', related_contract: 'C001' },
            { id: 'A002', audit_date: '2024-01-20', auditor: 'E004', finding: '供应商选择程序不规范', severity: '轻微', status: '已整改', related_contract: 'C002' },
            { id: 'A003', audit_date: '2024-01-18', auditor: 'E004', finding: '合同条款对企业不利', severity: '严重', status: '调查中', related_contract: 'C003' },
            { id: 'A004', audit_date: '2024-01-25', auditor: 'E004', finding: '付款审批流程存在漏洞', severity: '中等', status: '待整改', related_contract: 'C004' }
        ]
    },

    // 案例3：跨境走私网络分析
    case3: {
        id: 'case3',
        title: '东南亚毒品走私网络',
        description: '一个复杂的跨国毒品走私网络，涉及多个国家和地区。需要分析物流路线、人员流动、海关数据等多维信息。',
        objectives: [
            '绘制完整的走私路线和中转站',
            '识别关键的运输工具和伪装方式',
            '分析走私时间规律和季节性特征',
            '追踪毒品的源头和最终销售网络'
        ],
        dataSources: [
            { name: 'routes', label: '运输路线', icon: '🗺️', description: '走私路线和中转站信息' },
            { name: 'vehicles', label: '运输工具', icon: '🚢', description: '船只、车辆等运输工具档案' },
            { name: 'customs', label: '海关记录', icon: '🛃', description: '出入境和货物检查记录' },
            { name: 'seizures', label: '缉获记录', icon: '📦', description: '执法部门缉获毒品的记录' },
            { name: 'locations', label: '地点信息', icon: '📍', description: '仓库、码头等关键地点' },
            { name: 'timeline', label: '时间轴', icon: '⏰', description: '走私活动的时间序列分析' }
        ],
        routes: [
            { id: 'R001', origin: '金三角地区', destination: '广州港', distance: '2800km', transport_method: '陆路+海运', risk_level: '高', usage_frequency: '每月2-3次' },
            { id: 'R002', origin: '广州港', destination: '香港', distance: '180km', transport_method: '快艇', risk_level: '中', usage_frequency: '每周1-2次' },
            { id: 'R003', origin: '香港', destination: '东京', distance: '2900km', transport_method: '货轮', risk_level: '低', usage_frequency: '每月1次' },
            { id: 'R004', origin: '曼谷', destination: '新加坡', distance: '1400km', transport_method: '陆路', risk_level: '中', usage_frequency: '每月3-4次' },
            { id: 'R005', origin: '新加坡', destination: '悉尼', distance: '6300km', transport_method: '集装箱船', risk_level: '低', usage_frequency: '每季度1次' }
        ],
        vehicles: [
            { id: 'V001', type: '货轮', name: '海洋之星号', registration: 'HK-2024-001', capacity: '5000吨', owner: '远洋运输公司', last_inspection: '2023-12-15', status: '监控中' },
            { id: 'V002', type: '快艇', name: '闪电号', registration: 'GZ-2023-088', capacity: '2吨', owner: '个人', last_inspection: '2024-01-10', status: '已扣押' },
            { id: 'V003', type: '卡车', name: '东风重卡', registration: '粤A-88888', capacity: '20吨', owner: '物流公司', last_inspection: '2024-01-05', status: '正常' },
            { id: 'V004', type: '集装箱', name: 'CSLU-123456', registration: 'ISO标准', capacity: '28立方米', owner: '中远海运', last_inspection: '2023-11-20', status: '失踪' }
        ],
        customs: [
            { id: 'C001', port: '广州港', date: '2024-01-15', vessel: 'V001', cargo_type: '电子产品', declared_value: 500000, actual_inspection: '未检查', officer: '李海关' },
            { id: 'C002', port: '香港港', date: '2024-01-18', vessel: 'V002', cargo_type: '日用品', declared_value: 50000, actual_inspection: '例行检查', officer: '陈关员' },
            { id: 'C003', port: '深圳湾', date: '2024-01-12', vessel: 'V003', cargo_type: '建材', declared_value: 200000, actual_inspection: '重点检查', officer: '王检查员' },
            { id: 'C004', port: '新加坡港', date: '2024-01-20', vessel: 'V004', cargo_type: '机械设备', declared_value: 800000, actual_inspection: 'X光扫描', officer: 'Singh Officer' }
        ],
        seizures: [
            { id: 'S001', date: '2024-01-22', location: '广州港码头', substance: '海洛因', quantity: '50公斤', estimated_value: 5000000, arresting_agency: '广州缉毒队', case_status: '调查中' },
            { id: 'S002', date: '2024-01-19', location: '深圳罗湖', substance: '冰毒', quantity: '20公斤', estimated_value: 2000000, arresting_agency: '深圳公安', case_status: '已起诉' },
            { id: 'S003', date: '2024-01-16', location: '香港海域', substance: '可卡因', quantity: '30公斤', estimated_value: 3000000, arresting_agency: '香港水警', case_status: '审理中' },
            { id: 'S004', date: '2024-01-25', location: '东莞仓库', substance: '芬太尼', quantity: '5公斤', estimated_value: 1000000, arresting_agency: '东莞缉毒', case_status: '侦查中' }
        ],
        locations: [
            { id: 'L001', name: '广州港3号码头', type: '港口', coordinates: '23.0969,113.2277', security_level: '中等', surveillance: '有监控', access_control: '需要通行证' },
            { id: 'L002', name: '深圳湾仓库区', type: '仓库', coordinates: '22.4929,113.9441', security_level: '高', surveillance: '24小时监控', access_control: '严格管制' },
            { id: 'L003', name: '东莞物流园', type: '物流中心', coordinates: '23.0489,113.7447', security_level: '低', surveillance: '部分监控', access_control: '开放式' },
            { id: 'L004', name: '珠海渔港', type: '渔港', coordinates: '22.2569,113.5547', security_level: '低', surveillance: '无监控', access_control: '自由进出' }
        ],
        timeline: [
            { id: 'T001', date: '2024-01-10', event: '货物从金三角出发', location: '缅甸边境', participants: ['运输团伙'], significance: '走私活动开始' },
            { id: 'T002', date: '2024-01-15', event: '货物抵达广州港', location: '广州港', participants: ['码头工人', '接货人员'], significance: '进入中国境内' },
            { id: 'T003', date: '2024-01-18', event: '部分货物转运香港', location: '香港', participants: ['快艇司机'], significance: '分流操作' },
            { id: 'T004', date: '2024-01-22', event: '警方突击检查', location: '广州港', participants: ['缉毒警察'], significance: '案件暴露' }
        ]
    },

    // 案例4：网络攻击溯源分析
    case4: {
        id: 'case4',
        title: 'APT组织网络攻击调查',
        description: '某高级持续性威胁(APT)组织对多家企业发起网络攻击。需要分析攻击手法、恶意软件、网络流量等数字证据。',
        objectives: [
            '识别攻击者的技术特征和手法',
            '分析恶意软件的功能和传播方式',
            '追踪攻击的源头和中转服务器',
            '评估数据泄露的范围和影响'
        ],
        dataSources: [
            { name: 'incidents', label: '安全事件', icon: '🚨', description: '各类网络安全事件记录' },
            { name: 'malware', label: '恶意软件', icon: '🦠', description: '恶意软件样本和分析报告' },
            { name: 'network_logs', label: '网络日志', icon: '📊', description: '网络流量和连接日志' },
            { name: 'compromised_systems', label: '受害系统', icon: '💻', description: '被攻击的系统和设备信息' },
            { name: 'indicators', label: '威胁指标', icon: '🎯', description: 'IOC指标和威胁情报' },
            { name: 'forensics', label: '数字取证', icon: '🔬', description: '数字取证分析结果' }
        ],
        incidents: [
            { id: 'I001', date: '2024-01-15', target: '某科技公司', attack_type: '鱼叉式钓鱼', severity: '高', status: '调查中', affected_systems: 15, data_compromised: '客户数据库' },
            { id: 'I002', date: '2024-01-18', target: '金融机构A', attack_type: '供应链攻击', severity: '极高', status: '已遏制', affected_systems: 8, data_compromised: '交易记录' },
            { id: 'I003', date: '2024-01-20', target: '政府部门B', attack_type: '水坑攻击', severity: '中', status: '已修复', affected_systems: 3, data_compromised: '内部文档' },
            { id: 'I004', date: '2024-01-22', target: '制造企业C', attack_type: '勒索软件', severity: '高', status: '恢复中', affected_systems: 25, data_compromised: '生产数据' }
        ],
        malware: [
            { id: 'M001', name: 'ShadowRAT', type: '远程访问木马', first_seen: '2024-01-10', file_hash: 'a1b2c3d4e5f6...', size: '2.5MB', persistence: '注册表', c2_server: '185.243.115.89' },
            { id: 'M002', name: 'StealthLoader', type: '下载器', first_seen: '2024-01-12', file_hash: 'f6e5d4c3b2a1...', size: '1.2MB', persistence: '服务', c2_server: '104.21.45.78' },
            { id: 'M003', name: 'DataExfil', type: '数据窃取', first_seen: '2024-01-16', file_hash: '123456789abc...', size: '3.8MB', persistence: '计划任务', c2_server: '172.67.134.23' },
            { id: 'M004', name: 'CryptoLocker', type: '勒索软件', first_seen: '2024-01-20', file_hash: 'abcdef123456...', size: '4.2MB', persistence: '启动项', c2_server: '198.54.117.200' }
        ],
        network_logs: [
            { id: 'N001', timestamp: '2024-01-15 14:23:15', source_ip: '192.168.1.100', dest_ip: '185.243.115.89', port: 443, protocol: 'HTTPS', bytes: 15680, status: '可疑' },
            { id: 'N002', timestamp: '2024-01-18 09:45:32', source_ip: '10.0.0.50', dest_ip: '104.21.45.78', port: 80, protocol: 'HTTP', bytes: 8924, status: '恶意' },
            { id: 'N003', timestamp: '2024-01-20 16:12:08', source_ip: '172.16.0.25', dest_ip: '172.67.134.23', port: 8080, protocol: 'TCP', bytes: 245760, status: '数据泄露' },
            { id: 'N004', timestamp: '2024-01-22 11:38:47', source_ip: '192.168.10.15', dest_ip: '198.54.117.200', port: 443, protocol: 'HTTPS', bytes: 3456, status: '勒索通信' }
        ],
        compromised_systems: [
            { id: 'S001', hostname: 'WEB-SERVER-01', ip: '192.168.1.100', os: 'Windows Server 2019', compromise_date: '2024-01-15', attack_vector: '钓鱼邮件', current_status: '已隔离' },
            { id: 'S002', hostname: 'DB-SERVER-02', ip: '10.0.0.50', os: 'Linux Ubuntu 20.04', compromise_date: '2024-01-18', attack_vector: '供应链', current_status: '清理中' },
            { id: 'S003', hostname: 'WORKSTATION-03', ip: '172.16.0.25', os: 'Windows 10', compromise_date: '2024-01-20', attack_vector: '水坑网站', current_status: '已修复' },
            { id: 'S004', hostname: 'FILE-SERVER-04', ip: '192.168.10.15', os: 'Windows Server 2016', compromise_date: '2024-01-22', attack_vector: '横向移动', current_status: '恢复中' }
        ],
        indicators: [
            { id: 'IOC001', type: 'IP地址', value: '185.243.115.89', threat_type: 'C&C服务器', confidence: '高', first_seen: '2024-01-10', last_seen: '2024-01-25' },
            { id: 'IOC002', type: '域名', value: 'malicious-update.com', threat_type: '恶意域名', confidence: '中', first_seen: '2024-01-12', last_seen: '2024-01-23' },
            { id: 'IOC003', type: '文件哈希', value: 'a1b2c3d4e5f6...', threat_type: '恶意文件', confidence: '高', first_seen: '2024-01-15', last_seen: '2024-01-22' },
            { id: 'IOC004', type: 'URL', value: 'http://evil-site.net/payload', threat_type: '恶意载荷', confidence: '极高', first_seen: '2024-01-18', last_seen: '2024-01-24' }
        ],
        forensics: [
            { id: 'F001', evidence_type: '内存镜像', system: 'S001', collection_date: '2024-01-16', analyst: '张取证员', findings: '发现RAT进程和网络连接', status: '已分析' },
            { id: 'F002', evidence_type: '硬盘镜像', system: 'S002', collection_date: '2024-01-19', analyst: '李分析师', findings: '数据库被非法访问', status: '分析中' },
            { id: 'F003', evidence_type: '网络数据包', system: 'S003', collection_date: '2024-01-21', analyst: '王专家', findings: '发现数据外泄行为', status: '已完成' },
            { id: 'F004', evidence_type: '日志文件', system: 'S004', collection_date: '2024-01-23', analyst: '赵工程师', findings: '勒索软件加密过程', status: '待分析' }
        ]
    },

    // 案例5：保险欺诈调查
    case5: {
        id: 'case5',
        title: '医疗保险欺诈网络调查',
        description: '某医疗保险欺诈网络通过虚假诊断、过度治疗等手段骗取保险金。需要分析医疗记录、保险理赔、医患关系等。',
        objectives: [
            '识别虚假医疗诊断和治疗记录',
            '分析医疗机构的异常理赔模式',
            '发现医生、患者、保险公司的串通行为',
            '计算保险欺诈造成的经济损失'
        ],
        dataSources: [
            { name: 'claims', label: '理赔申请', icon: '📋', description: '保险理赔申请和审批记录' },
            { name: 'medical_records', label: '医疗记录', icon: '🏥', description: '患者的诊断和治疗记录' },
            { name: 'doctors', label: '医生档案', icon: '👨‍⚕️', description: '涉案医生的执业信息' },
            { name: 'patients', label: '患者信息', icon: '🤒', description: '参与欺诈的患者档案' },
            { name: 'hospitals', label: '医疗机构', icon: '🏥', description: '涉案医疗机构信息' },
            { name: 'investigations', label: '调查记录', icon: '🔍', description: '保险公司的调查发现' }
        ],
        claims: [
            { id: 'C001', claim_number: 'INS-2024-001', patient_id: 'P001', doctor_id: 'D001', hospital_id: 'H001', diagnosis: '腰椎间盘突出', claim_amount: 85000, approval_date: '2024-01-15', status: '已支付' },
            { id: 'C002', claim_number: 'INS-2024-002', patient_id: 'P002', doctor_id: 'D002', hospital_id: 'H002', diagnosis: '颈椎病', claim_amount: 65000, approval_date: '2024-01-18', status: '审核中' },
            { id: 'C003', claim_number: 'INS-2024-003', patient_id: 'P003', doctor_id: 'D001', hospital_id: 'H001', diagnosis: '膝关节炎', claim_amount: 45000, approval_date: '2024-01-20', status: '已支付' },
            { id: 'C004', claim_number: 'INS-2024-004', patient_id: 'P004', doctor_id: 'D003', hospital_id: 'H003', diagnosis: '肩周炎', claim_amount: 38000, approval_date: '2024-01-22', status: '已拒绝' }
        ],
        medical_records: [
            { id: 'M001', patient_id: 'P001', doctor_id: 'D001', date: '2024-01-10', diagnosis: '腰椎间盘突出', treatment: 'MRI检查+物理治疗', cost: 12000, duration: '30天', severity: '中度' },
            { id: 'M002', patient_id: 'P002', doctor_id: 'D002', date: '2024-01-12', diagnosis: '颈椎病', treatment: 'CT扫描+药物治疗', cost: 8500, duration: '21天', severity: '轻度' },
            { id: 'M003', patient_id: 'P003', doctor_id: 'D001', date: '2024-01-14', diagnosis: '膝关节炎', treatment: '关节镜检查+注射治疗', cost: 15000, duration: '45天', severity: '重度' },
            { id: 'M004', patient_id: 'P004', doctor_id: 'D003', date: '2024-01-16', diagnosis: '肩周炎', treatment: '超声检查+康复训练', cost: 6800, duration: '28天', severity: '轻度' }
        ],
        doctors: [
            { id: 'D001', name: '张主任', specialty: '骨科', license: 'DOC-2015-001', hospital_id: 'H001', experience: '15年', suspicious_claims: 8, total_claims: 45, success_rate: '95%' },
            { id: 'D002', name: '李医生', specialty: '神经科', license: 'DOC-2018-002', hospital_id: 'H002', experience: '8年', suspicious_claims: 3, total_claims: 28, success_rate: '89%' },
            { id: 'D003', name: '王医师', specialty: '康复科', license: 'DOC-2020-003', hospital_id: 'H003', experience: '5年', suspicious_claims: 1, total_claims: 15, success_rate: '73%' },
            { id: 'D004', name: '赵专家', specialty: '影像科', license: 'DOC-2012-004', hospital_id: 'H001', experience: '18年', suspicious_claims: 5, total_claims: 62, success_rate: '92%' }
        ],
        patients: [
            { id: 'P001', name: '陈先生', age: 45, gender: '男', occupation: '司机', insurance_type: '职工医保', claim_history: 3, total_claimed: 180000, suspicious_flag: true },
            { id: 'P002', name: '刘女士', age: 38, gender: '女', occupation: '会计', insurance_type: '城镇医保', claim_history: 2, total_claimed: 95000, suspicious_flag: false },
            { id: 'P003', name: '王大爷', age: 67, gender: '男', occupation: '退休', insurance_type: '新农合', claim_history: 5, total_claimed: 220000, suspicious_flag: true },
            { id: 'P004', name: '李阿姨', age: 52, gender: '女', occupation: '教师', insurance_type: '职工医保', claim_history: 1, total_claimed: 38000, suspicious_flag: false }
        ],
        hospitals: [
            { id: 'H001', name: '仁爱医院', type: '民营', level: '三级', location: '上海', established: '2010', suspicious_claims: 15, total_claims: 120, audit_score: 65 },
            { id: 'H002', name: '康复中心', type: '专科', level: '二级', location: '北京', established: '2015', suspicious_claims: 8, total_claims: 85, audit_score: 78 },
            { id: 'H003', name: '社区医院', type: '公立', level: '一级', location: '广州', established: '2008', suspicious_claims: 3, total_claims: 45, audit_score: 85 },
            { id: 'H004', name: '中医诊所', type: '民营', level: '门诊', location: '深圳', established: '2018', suspicious_claims: 12, total_claims: 95, audit_score: 58 }
        ],
        investigations: [
            { id: 'INV001', case_id: 'C001', investigator: '调查员A', start_date: '2024-01-16', findings: '患者症状与诊断不符', evidence: '医学影像造假', status: '确认欺诈', confidence: '高' },
            { id: 'INV002', case_id: 'C002', investigator: '调查员B', start_date: '2024-01-19', findings: '治疗方案过度', evidence: '不必要的检查项目', status: '调查中', confidence: '中' },
            { id: 'INV003', case_id: 'C003', investigator: '调查员A', start_date: '2024-01-21', findings: '医生患者串通', evidence: '通话记录异常', status: '确认欺诈', confidence: '极高' },
            { id: 'INV004', case_id: 'C004', investigator: '调查员C', start_date: '2024-01-23', findings: '诊断合理', evidence: '医疗记录完整', status: '排除欺诈', confidence: '高' }
        ]
    },
	
	// 案例6：数据关联合并
    case6: {
        id: 'case6',
        title: '数据关联合并操作',
        description: '将分散在多个数据源的数据关联合并为一份数据',
        objectives: [
            '将分散在两个表的数据关联合并到一个表中'
        ],
        dataSources: [
            { name: 'name_gender', label: '人员性别', icon: '👨‍⚕️', description: '人员的性别信息' },
            { name: 'name_birthday', label: '人员出生日期', icon: '⏰', description: '人员的出生日期' }
        ],
        name_gender: [
            { 姓名: '王大明', 性别: '男'},
			{ 姓名: '李小花', 性别: '女'},
			{ 姓名: '张伟', 性别: '男'},
			{ 姓名: '刘思思', 性别: '女'},
			{ 姓名: '陈楠', 性别: '男'},
			{ 姓名: '杨帆', 性别: '男'},
			{ 姓名: '赵静', 性别: '女'},
			{ 姓名: '黄蓉', 性别: '女'},
			{ 姓名: '周波', 性别: '男'},
			{ 姓名: '吴莉', 性别: '女'},
			{ 姓名: '徐飞', 性别: '男'},
			{ 姓名: '孙悦', 性别: '女'},
			{ 姓名: '马超', 性别: '男'},
			{ 姓名: '朱丽', 性别: '女'},
			{ 姓名: '高峰', 性别: '男'},
			{ 姓名: '林涛	', 性别: '男'},
			{ 姓名: '张婷', 性别: '女'},
			{ 姓名: '李强', 性别: '男'},
			{ 姓名: '周杰', 性别: '男'},
			{ 姓名: '吴越', 性别: '女'}
        ],
        name_birthday: [
            { 姓名: '周波', 出生日期: '1993-6-23'},
			{ 姓名: '杨帆', 出生日期: '1992-8-10'},
			{ 姓名: '李小花', 出生日期: '1990-7-16'},
			{ 姓名: '刘思思', 出生日期: '1995-5-25'},
			{ 姓名: '王大明', 出生日期: '1985-3-22'},
			{ 姓名: '黄蓉', 出生日期: '1975-12-5'},
			{ 姓名: '陈楠', 出生日期: '1982-9-14'},
			{ 姓名: '张伟', 出生日期: '1978-11-30'},
			{ 姓名: '赵静', 出生日期: '1988-4-18'},
			{ 姓名: '吴莉', 出生日期: '1980-1-1'},
			{ 姓名: '马超', 出生日期: '1972-2-8'},
			{ 姓名: '朱丽', 出生日期: '1994-11-15'},
			{ 姓名: '徐飞', 出生日期: '1989-7-11'},
			{ 姓名: '孙悦', 出生日期: '1997-8-30'},
			{ 姓名: '张婷', 出生日期: '1998-3-14'},
			{ 姓名: '林涛', 出生日期: '1999-10-30'},
			{ 姓名: '高峰', 出生日期: '1983-9-20'},
			{ 姓名: '李强', 出生日期: '1991-4-9'},
			{ 姓名: '周杰', 出生日期: '1986-6-18'},
			{ 姓名: '吴越', 出生日期: '1999-10-30'}
        ]
    }
};

// 案例管理函数
function getCaseData(caseId) {
    return casesData[caseId] || casesData.case1;
}

// 获取所有案例列表
function getAllCases() {
    return Object.values(casesData).map(caseData => ({
        id: caseData.id,
        title: caseData.title,
        description: caseData.description
    }));
}

// 获取案例集合信息
function getCaseCollection(collectionId) {
    return caseCollections[collectionId];
}

// 获取所有案例集合
function getAllCaseCollections() {
    return Object.values(caseCollections);
}

// 根据案例集合获取案例列表
function getCasesByCollection(collectionId) {
    const collection = caseCollections[collectionId];
    if (!collection) return [];
    
    return collection.cases.map(caseId => getCaseData(caseId)).filter(Boolean);
}

// 切换案例数据
function switchCase(caseId) {
    const caseData = getCaseData(caseId);
    
    // 更新全局数据
    if (window.mockData && caseData.dataSources) {
        // 清空现有数据
        Object.keys(window.mockData).forEach(key => {
            window.mockData[key] = [];
        });
        
        // 根据案例的数据源动态加载数据
        caseData.dataSources.forEach(source => {
            const dataArray = caseData[source.name];
            if (dataArray && Array.isArray(dataArray)) {
                window.mockData[source.name] = dataArray;
            }
        });
        
        // 为了向后兼容，如果案例还有旧的数据结构，也加载它们
        ['suspects', 'transactions', 'communications', 'accounts'].forEach(key => {
            if (caseData[key] && Array.isArray(caseData[key])) {
                window.mockData[key] = caseData[key];
            }
        });
    }
    
    return caseData;
}

// 获取案例统计信息
function getCaseStats(caseId) {
    const caseData = getCaseData(caseId);
    if (!caseData || !caseData.dataSources) return null;
    
    const stats = {};
    let totalRecords = 0;
    
    // 根据数据源动态计算统计信息
    caseData.dataSources.forEach(source => {
        const dataArray = caseData[source.name];
        if (dataArray && Array.isArray(dataArray)) {
            stats[source.name] = dataArray.length;
            totalRecords += dataArray.length;
        } else {
            stats[source.name] = 0;
        }
    });
    
    stats.totalRecords = totalRecords;
    stats.dataSourceCount = caseData.dataSources.length;
    
    return stats;
}

// 获取案例所属的集合
function getCaseCollectionsByCase(caseId) {
    return Object.values(caseCollections).filter(collection => 
        collection.cases.includes(caseId)
    );
}

// 导出到全局作用域
if (typeof window !== 'undefined') {
    window.caseCollections = caseCollections;
    window.casesData = casesData;
    window.getCaseData = getCaseData;
    window.getAllCases = getAllCases;
    window.getCaseCollection = getCaseCollection;
    window.getAllCaseCollections = getAllCaseCollections;
    window.getCasesByCollection = getCasesByCollection;
    window.switchCase = switchCase;
    window.getCaseStats = getCaseStats;
    window.getCaseCollectionsByCase = getCaseCollectionsByCase;
}