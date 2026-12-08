// 案例数据
const casesData = {
    // 攻击案例
    attackCases: [
        {
            id: 'apt_attack',
            title: 'APT高级持续威胁攻击',
            description: '模拟高级持续威胁攻击者对企业网络的渗透过程',
            difficulty: 'hard',
            scenario: '您是一名高级威胁攻击者，目标是获取目标企业的核心商业数据。该企业是一家金融科技公司，拥有严密的安全防护。您需要制定完整的攻击策略来实现目标。',
            steps: [
                {
                    title: '侦察阶段 - 信息收集',
                    description: '选择您的初始侦察方式',
                    choices: [
                        {
                            text: '通过社交媒体收集员工信息',
                            feedback: '正确选择！社交工程是APT攻击的常见起点，可以获取目标员工的个人信息用于后续钓鱼攻击。',
                            score: 20,
                            correct: true,
                            nextStep: 1
                        },
                        {
                            text: '直接扫描目标网络端口',
                            feedback: '这种方式过于激进，容易被安全设备检测到。APT攻击通常采用更隐蔽的方式。',
                            score: 5,
                            correct: false,
                            nextStep: 1
                        },
                        {
                            text: '购买暗网上的企业员工数据',
                            feedback: '虽然可行，但成本较高且可能获取到过时信息。社交媒体侦察更经济有效。',
                            score: 10,
                            correct: false,
                            nextStep: 1
                        }
                    ]
                },
                {
                    title: '初始访问 - 获得立足点',
                    description: '基于收集的信息，选择获得初始访问的方式',
                    choices: [
                        {
                            text: '发送钓鱼邮件给目标员工',
                            feedback: '优秀选择！针对性钓鱼邮件是APT攻击最常用的初始访问方式，成功率较高。',
                            score: 25,
                            correct: true,
                            nextStep: 2
                        },
                        {
                            text: '利用公开的软件漏洞进行攻击',
                            feedback: '风险较高，现代企业通常有补丁管理流程。钓鱼攻击更适合作为初始访问方式。',
                            score: 15,
                            correct: false,
                            nextStep: 2
                        },
                        {
                            text: '物理入侵企业办公场所',
                            feedback: '物理攻击风险极高且不符合APT的隐蔽性要求。',
                            score: 5,
                            correct: false,
                            nextStep: 2
                        }
                    ]
                },
                {
                    title: '立足 - 建立持久访问',
                    description: '成功获得初始访问后，选择建立持久访问的方式',
                    choices: [
                        {
                            text: '安装后门程序并建立C&C通信',
                            feedback: '正确！建立命令控制通信是APT攻击的关键步骤，确保持久访问和远程控制。',
                            score: 25,
                            correct: true,
                            nextStep: 3
                        },
                        {
                            text: '立即开始下载敏感文件',
                            feedback: '过于急躁！应该先建立稳定的访问通道，否则容易被发现并失去访问权限。',
                            score: 10,
                            correct: false,
                            nextStep: 3
                        },
                        {
                            text: '修改系统日志隐藏踪迹',
                            feedback: '虽然重要，但应该先确保访问的持久性。修改日志是后续步骤。',
                            score: 15,
                            correct: false,
                            nextStep: 3
                        }
                    ]
                },
                {
                    title: '权限提升 - 获得更高权限',
                    description: '选择权限提升的策略',
                    choices: [
                        {
                            text: '利用本地提权漏洞获得管理员权限',
                            feedback: '优秀策略！获得管理员权限是横向移动和访问敏感数据的前提。',
                            score: 20,
                            correct: true,
                            nextStep: 4
                        },
                        {
                            text: '尝试破解其他用户密码',
                            feedback: '效率较低且容易触发账户锁定警报。利用技术漏洞更高效。',
                            score: 10,
                            correct: false,
                            nextStep: 4
                        },
                        {
                            text: '窃取当前用户的凭证',
                            feedback: '当前权限可能不足以访问核心数据，需要获得更高权限。',
                            score: 15,
                            correct: false,
                            nextStep: 4
                        }
                    ]
                },
                {
                    title: '数据收集 - 完成攻击目标',
                    description: '最终阶段，选择数据收集和外泄的方式',
                    choices: [
                        {
                            text: '加密数据并分批小量传输',
                            feedback: '完美执行！分批传输避免触发DLP系统，加密确保传输安全。APT攻击成功！',
                            score: 30,
                            correct: true,
                            nextStep: -1
                        },
                        {
                            text: '一次性下载所有目标数据',
                            feedback: '风险极高！大量数据传输会被网络监控系统发现，可能前功尽弃。',
                            score: 5,
                            correct: false,
                            nextStep: -1
                        },
                        {
                            text: '先在内网中建立数据中转站',
                            feedback: '虽然谨慎，但增加了被发现的风险。直接加密传输更高效。',
                            score: 20,
                            correct: false,
                            nextStep: -1
                        }
                    ]
                }
            ],
            lessons: [
                'APT攻击通常采用多阶段、长期潜伏的策略',
                '社交工程和钓鱼邮件是最常见的初始攻击向量',
                '建立持久访问比立即获取数据更重要',
                '权限提升是访问敏感数据的关键步骤',
                '数据外泄需要避免触发安全监控系统'
            ]
        },
        {
            id: 'ransomware_attack',
            title: '勒索软件攻击',
            description: '模拟勒索软件攻击的完整流程',
            difficulty: 'medium',
            scenario: '您是勒索软件攻击组织的成员，目标是对一家中型制造企业进行勒索攻击。需要加密企业关键数据并要求赎金。',
            steps: [
                {
                    title: '目标选择 - 确定攻击目标',
                    description: '选择最合适的攻击目标',
                    choices: [
                        {
                            text: '选择安全防护相对薄弱的中小企业',
                            feedback: '明智选择！中小企业通常安全投入有限，成功率更高且更容易支付赎金。',
                            score: 20,
                            correct: true,
                            nextStep: 1
                        },
                        {
                            text: '攻击大型跨国企业',
                            feedback: '风险过高！大企业有专业安全团队和完善备份，攻击难度大且容易引起执法关注。',
                            score: 5,
                            correct: false,
                            nextStep: 1
                        },
                        {
                            text: '随机选择攻击目标',
                            feedback: '效率低下。应该选择有支付能力且安全防护较弱的目标。',
                            score: 10,
                            correct: false,
                            nextStep: 1
                        }
                    ]
                },
                {
                    title: '渗透方式 - 获得网络访问',
                    description: '选择进入目标网络的方式',
                    choices: [
                        {
                            text: '通过RDP暴力破解进入',
                            feedback: '有效方法！许多企业的RDP配置不当，是勒索软件常用的入口点。',
                            score: 25,
                            correct: true,
                            nextStep: 2
                        },
                        {
                            text: '购买VPN访问凭证',
                            feedback: '可行但成本较高，暴力破解RDP更经济高效。',
                            score: 15,
                            correct: false,
                            nextStep: 2
                        },
                        {
                            text: '发送包含恶意软件的邮件',
                            feedback: '风险较高，现代邮件安全系统能够检测恶意附件。',
                            score: 10,
                            correct: false,
                            nextStep: 2
                        }
                    ]
                },
                {
                    title: '横向移动 - 扩大攻击范围',
                    description: '成功进入网络后的下一步行动',
                    choices: [
                        {
                            text: '扫描网络寻找更多可控制的系统',
                            feedback: '正确策略！横向移动确保能够控制更多系统，增加勒索的影响力。',
                            score: 25,
                            correct: true,
                            nextStep: 3
                        },
                        {
                            text: '立即开始加密当前系统',
                            feedback: '过于急躁！应该先控制更多系统以增加谈判筹码。',
                            score: 10,
                            correct: false,
                            nextStep: 3
                        },
                        {
                            text: '寻找并删除备份文件',
                            feedback: '重要但不是优先级最高的任务。应该先扩大控制范围。',
                            score: 15,
                            correct: false,
                            nextStep: 3
                        }
                    ]
                },
                {
                    title: '数据外泄 - 增加勒索筹码',
                    description: '在加密前选择额外的勒索手段',
                    choices: [
                        {
                            text: '窃取敏感数据作为双重勒索',
                            feedback: '现代勒索攻击的标准做法！数据泄露威胁增加受害者支付意愿。',
                            score: 20,
                            correct: true,
                            nextStep: 4
                        },
                        {
                            text: '直接进行加密攻击',
                            feedback: '传统方式，但双重勒索能够获得更好的效果。',
                            score: 15,
                            correct: false,
                            nextStep: 4
                        },
                        {
                            text: '先破坏系统再进行加密',
                            feedback: '过度破坏可能导致数据无法恢复，影响赎金支付。',
                            score: 5,
                            correct: false,
                            nextStep: 4
                        }
                    ]
                },
                {
                    title: '勒索执行 - 完成攻击',
                    description: '选择最终的勒索策略',
                    choices: [
                        {
                            text: '设置合理的赎金金额并提供明确的支付方式',
                            feedback: '完美执行！合理的赎金和清晰的支付流程提高支付概率。勒索攻击成功！',
                            score: 30,
                            correct: true,
                            nextStep: -1
                        },
                        {
                            text: '要求极高的赎金金额',
                            feedback: '过高的赎金可能导致受害者选择不支付。合理定价更重要。',
                            score: 10,
                            correct: false,
                            nextStep: -1
                        },
                        {
                            text: '不提供解密保证',
                            feedback: '缺乏信任会降低支付意愿。需要建立"可信"的勒索流程。',
                            score: 5,
                            correct: false,
                            nextStep: -1
                        }
                    ]
                }
            ],
            lessons: [
                '目标选择比攻击技术更重要',
                'RDP是勒索软件攻击的常见入口点',
                '横向移动扩大攻击影响范围',
                '双重勒索增加攻击成功率',
                '合理的赎金定价提高支付概率'
            ]
        },
        {
            id: 'social_engineering',
            title: '社会工程学攻击',
            description: '通过心理操控获取敏感信息或访问权限',
            difficulty: 'easy',
            scenario: '您需要获取目标公司的内部网络访问权限，但不能使用技术手段。您必须通过社会工程学技巧来达成目标。',
            steps: [
                {
                    title: '目标研究 - 了解攻击对象',
                    description: '选择您的信息收集方式',
                    choices: [
                        {
                            text: '研究公司组织架构和员工职责',
                            feedback: '优秀开始！了解组织结构有助于识别关键目标和权限分配。',
                            score: 20,
                            correct: true,
                            nextStep: 1
                        },
                        {
                            text: '专注于技术系统漏洞',
                            feedback: '这是技术攻击方式，不符合社会工程学的要求。',
                            score: 5,
                            correct: false,
                            nextStep: 1
                        },
                        {
                            text: '收集员工个人兴趣爱好',
                            feedback: '有用但不是最重要的。组织架构信息对攻击规划更关键。',
                            score: 10,
                            correct: false,
                            nextStep: 1
                        }
                    ]
                },
                {
                    title: '建立信任 - 获得目标信任',
                    description: '选择建立信任关系的方式',
                    choices: [
                        {
                            text: '冒充IT支持人员联系目标',
                            feedback: '经典策略！IT人员身份容易获得信任且有合理的权限请求理由。',
                            score: 25,
                            correct: true,
                            nextStep: 2
                        },
                        {
                            text: '冒充高级管理人员',
                            feedback: '风险较高，员工可能通过其他渠道验证身份。IT人员身份更可信。',
                            score: 15,
                            correct: false,
                            nextStep: 2
                        },
                        {
                            text: '冒充外部合作伙伴',
                            feedback: '可能需要了解具体的合作关系，复杂度较高。',
                            score: 10,
                            correct: false,
                            nextStep: 2
                        }
                    ]
                },
                {
                    title: '施加压力 - 创造紧迫感',
                    description: '选择创造紧迫感的方式',
                    choices: [
                        {
                            text: '声称系统存在安全威胁需要立即处理',
                            feedback: '非常有效！安全威胁创造了强烈的紧迫感，降低了目标的防范意识。',
                            score: 25,
                            correct: true,
                            nextStep: 3
                        },
                        {
                            text: '声称CEO要求立即执行某项任务',
                            feedback: '可能有效，但员工可能会验证指令来源。安全威胁更难验证。',
                            score: 15,
                            correct: false,
                            nextStep: 3
                        },
                        {
                            text: '提供奖励诱惑目标配合',
                            feedback: '可能引起怀疑。紧迫的安全威胁更容易让人失去理智判断。',
                            score: 10,
                            correct: false,
                            nextStep: 3
                        }
                    ]
                },
                {
                    title: '信息收集 - 获取关键信息',
                    description: '选择获取访问凭证的方式',
                    choices: [
                        {
                            text: '要求目标重置密码并告知新密码',
                            feedback: '聪明的方法！以安全为理由要求密码重置，获取有效凭证。',
                            score: 20,
                            correct: true,
                            nextStep: 4
                        },
                        {
                            text: '直接要求提供当前密码',
                            feedback: '过于直接，容易引起怀疑。密码重置的理由更合理。',
                            score: 10,
                            correct: false,
                            nextStep: 4
                        },
                        {
                            text: '要求安装远程协助软件',
                            feedback: '可行但复杂。直接获取凭证更高效。',
                            score: 15,
                            correct: false,
                            nextStep: 4
                        }
                    ]
                },
                {
                    title: '验证访问 - 确认攻击成功',
                    description: '获得凭证后的验证步骤',
                    choices: [
                        {
                            text: '立即测试凭证有效性并感谢目标配合',
                            feedback: '完美结束！快速验证确保凭证有效，感谢维持了良好关系。社工攻击成功！',
                            score: 30,
                            correct: true,
                            nextStep: -1
                        },
                        {
                            text: '等待几天后再测试凭证',
                            feedback: '风险较高，凭证可能在此期间被更改。应该立即验证。',
                            score: 15,
                            correct: false,
                            nextStep: -1
                        },
                        {
                            text: '继续索取更多信息',
                            feedback: '贪心可能导致暴露。适可而止更安全。',
                            score: 10,
                            correct: false,
                            nextStep: -1
                        }
                    ]
                }
            ],
            lessons: [
                '组织架构研究是社工攻击的基础',
                'IT人员身份最容易获得信任',
                '安全威胁能够创造有效的紧迫感',
                '以安全为理由的要求最难被拒绝',
                '适可而止避免暴露攻击意图'
            ]
        }
    ],

    // 应急响应案例
    responseCases: [
        {
            id: 'apt_response',
            title: 'APT攻击应急响应',
            description: '发现高级持续威胁攻击后的应急响应流程',
            difficulty: 'hard',
            scenario: '安全监控系统发现异常网络活动，初步分析显示可能是APT攻击。作为安全主管，您需要立即制定应急响应策略。',
            steps: [
                {
                    title: '威胁确认 - 验证攻击',
                    description: '首先需要确认是否真的遭受APT攻击',
                    choices: [
                        {
                            text: '立即启动应急响应小组进行深入调查',
                            feedback: '正确决策！APT攻击的隐蔽性要求专业团队进行详细分析确认。',
                            score: 20,
                            correct: true,
                            nextStep: 1
                        },
                        {
                            text: '先观察一段时间收集更多证据',
                            feedback: '过于被动！APT攻击每延误一分钟都可能造成更大损失。',
                            score: 5,
                            correct: false,
                            nextStep: 1
                        },
                        {
                            text: '立即断开所有网络连接',
                            feedback: '反应过度，可能影响正常业务。应该先确认威胁范围。',
                            score: 10,
                            correct: false,
                            nextStep: 1
                        }
                    ]
                },
                {
                    title: '影响评估 - 确定攻击范围',
                    description: '确认APT攻击后，需要评估影响范围',
                    choices: [
                        {
                            text: '全面检查日志和网络流量，确定受影响系统',
                            feedback: '优秀策略！全面的日志分析是确定APT攻击范围的关键。',
                            score: 25,
                            correct: true,
                            nextStep: 2
                        },
                        {
                            text: '重点检查关键业务系统',
                            feedback: '虽然重要，但APT攻击可能通过任何系统横向移动，需要全面检查。',
                            score: 15,
                            correct: false,
                            nextStep: 2
                        },
                        {
                            text: '询问员工是否发现异常',
                            feedback: 'APT攻击极其隐蔽，依赖员工发现不够可靠。需要技术手段分析。',
                            score: 10,
                            correct: false,
                            nextStep: 2
                        }
                    ]
                },
                {
                    title: '遏制措施 - 阻止攻击扩散',
                    description: '选择最适当的遏制策略',
                    choices: [
                        {
                            text: '隔离受感染系统并阻断恶意通信',
                            feedback: '正确做法！隔离感染源并切断C&C通信是遏制APT的关键。',
                            score: 25,
                            correct: true,
                            nextStep: 3
                        },
                        {
                            text: '继续监控攻击者行为收集情报',
                            feedback: '风险过高！应该优先阻止攻击扩散，而不是收集情报。',
                            score: 10,
                            correct: false,
                            nextStep: 3
                        },
                        {
                            text: '立即更改所有用户密码',
                            feedback: '虽然必要，但应该先隔离威胁源。密码更改是后续步骤。',
                            score: 15,
                            correct: false,
                            nextStep: 3
                        }
                    ]
                },
                {
                    title: '证据保全 - 收集调查证据',
                    description: '在清除威胁前，需要保全证据',
                    choices: [
                        {
                            text: '创建受感染系统的完整镜像备份',
                            feedback: '完美做法！完整的系统镜像为后续调查和法律程序提供关键证据。',
                            score: 20,
                            correct: true,
                            nextStep: 4
                        },
                        {
                            text: '只保存关键日志文件',
                            feedback: '不够全面，APT攻击的证据可能分布在系统各处。',
                            score: 10,
                            correct: false,
                            nextStep: 4
                        },
                        {
                            text: '立即开始清理恶意软件',
                            feedback: '过于急躁！清理前必须先保全证据，否则可能破坏调查线索。',
                            score: 5,
                            correct: false,
                            nextStep: 4
                        }
                    ]
                },
                {
                    title: '恢复与改进 - 系统恢复和防御加强',
                    description: '最后阶段的恢复和改进措施',
                    choices: [
                        {
                            text: '全面重建受影响系统并加强监控',
                            feedback: '最佳实践！重建确保彻底清除威胁，加强监控防止再次入侵。应急响应成功！',
                            score: 30,
                            correct: true,
                            nextStep: -1
                        },
                        {
                            text: '只清理恶意软件后恢复系统',
                            feedback: '风险较高，APT攻击者可能留有多个后门。重建更安全。',
                            score: 15,
                            correct: false,
                            nextStep: -1
                        },
                        {
                            text: '恢复系统但不做额外改进',
                            feedback: '错失改进机会！应该利用这次事件加强整体安全防护。',
                            score: 10,
                            correct: false,
                            nextStep: -1
                        }
                    ]
                }
            ],
            lessons: [
                'APT攻击需要立即启动应急响应程序',
                '全面的日志分析是确定影响范围的关键',
                '遏制措施必须快速果断执行',
                '证据保全对后续调查至关重要',
                '系统重建比简单清理更安全可靠'
            ]
        },
        {
            id: 'ransomware_response',
            title: '勒索软件应急响应',
            description: '企业遭受勒索软件攻击后的应急处理',
            difficulty: 'medium',
            scenario: '您的企业系统被勒索软件加密，生产线停止，攻击者要求支付比特币赎金。作为IT总监，您需要制定应急响应计划。',
            steps: [
                {
                    title: '立即响应 - 控制损失',
                    description: '发现勒索软件攻击后的第一反应',
                    choices: [
                        {
                            text: '立即隔离受感染系统，防止传播',
                            feedback: '正确！快速隔离是防止勒索软件进一步传播的关键第一步。',
                            score: 20,
                            correct: true,
                            nextStep: 1
                        },
                        {
                            text: '立即支付赎金以快速恢复',
                            feedback: '绝对错误！支付赎金不保证数据恢复，且会鼓励更多攻击。',
                            score: 0,
                            correct: false,
                            nextStep: 1
                        },
                        {
                            text: '尝试自己解密被加密的文件',
                            feedback: '现代勒索软件加密强度极高，自行解密几乎不可能。应该先控制传播。',
                            score: 5,
                            correct: false,
                            nextStep: 1
                        }
                    ]
                },
                {
                    title: '影响评估 - 评估损失范围',
                    description: '确定勒索软件的影响范围',
                    choices: [
                        {
                            text: '全面清点被加密的系统和数据',
                            feedback: '必要步骤！准确的损失评估是制定后续策略的基础。',
                            score: 25,
                            correct: true,
                            nextStep: 2
                        },
                        {
                            text: '重点关注核心业务系统',
                            feedback: '虽然重要，但需要全面评估才能制定完整的恢复计划。',
                            score: 15,
                            correct: false,
                            nextStep: 2
                        },
                        {
                            text: '先联系网络安全公司求助',
                            feedback: '外部帮助很重要，但应该先进行内部评估了解情况。',
                            score: 10,
                            correct: false,
                            nextStep: 2
                        }
                    ]
                },
                {
                    title: '备份检查 - 寻找恢复途径',
                    description: '检查数据备份的可用性',
                    choices: [
                        {
                            text: '检查离线备份和云备份的完整性',
                            feedback: '关键步骤！有效的备份是无需支付赎金的最佳恢复方式。',
                            score: 25,
                            correct: true,
                            nextStep: 3
                        },
                        {
                            text: '只检查本地备份系统',
                            feedback: '不够全面，勒索软件可能已经影响本地备份。需要检查所有备份源。',
                            score: 15,
                            correct: false,
                            nextStep: 3
                        },
                        {
                            text: '放弃备份恢复，直接重建系统',
                            feedback: '过于极端！备份恢复通常比完全重建更快且数据损失更少。',
                            score: 10,
                            correct: false,
                            nextStep: 3
                        }
                    ]
                },
                {
                    title: '恢复策略 - 制定恢复计划',
                    description: '基于评估结果制定恢复策略',
                    choices: [
                        {
                            text: '优先恢复核心业务系统，逐步恢复全部功能',
                            feedback: '明智策略！分优先级的恢复确保业务快速重启并有序恢复。',
                            score: 20,
                            correct: true,
                            nextStep: 4
                        },
                        {
                            text: '同时恢复所有系统',
                            feedback: '资源分散可能导致恢复缓慢。优先级恢复更高效。',
                            score: 10,
                            correct: false,
                            nextStep: 4
                        },
                        {
                            text: '等待攻击者主动联系',
                            feedback: '被动等待只会延长业务中断时间。应该主动执行恢复计划。',
                            score: 5,
                            correct: false,
                            nextStep: 4
                        }
                    ]
                },
                {
                    title: '防护加强 - 防止再次攻击',
                    description: '在恢复过程中加强安全防护',
                    choices: [
                        {
                            text: '部署端点检测响应(EDR)和网络监控',
                            feedback: '完美策略！现代安全工具能够检测和阻止勒索软件攻击。应急响应成功！',
                            score: 30,
                            correct: true,
                            nextStep: -1
                        },
                        {
                            text: '只更新防病毒软件',
                            feedback: '传统防病毒软件对现代勒索软件效果有限。需要更先进的防护。',
                            score: 10,
                            correct: false,
                            nextStep: -1
                        },
                        {
                            text: '加强员工安全培训',
                            feedback: '培训很重要，但技术防护措施更直接有效。',
                            score: 15,
                            correct: false,
                            nextStep: -1
                        }
                    ]
                }
            ],
            lessons: [
                '快速隔离是防止勒索软件传播的关键',
                '绝不要轻易支付赎金',
                '定期的离线备份是最佳防护',
                '优先级恢复策略提高效率',
                '现代安全工具对防护勒索软件至关重要'
            ]
        },
        {
            id: 'data_breach_response',
            title: '数据泄露应急响应',
            description: '发现客户个人数据泄露后的应急处理流程',
            difficulty: 'medium',
            scenario: '您的公司发现黑客窃取了包含10万客户个人信息的数据库。作为合规总监，您需要按照法律要求进行应急响应。',
            steps: [
                {
                    title: '威胁遏制 - 停止数据泄露',
                    description: '发现数据泄露后的第一步行动',
                    choices: [
                        {
                            text: '立即关闭泄露源并保全证据',
                            feedback: '正确决策！快速止损并保全证据是数据泄露响应的首要任务。',
                            score: 20,
                            correct: true,
                            nextStep: 1
                        },
                        {
                            text: '先评估法律后果再采取行动',
                            feedback: '过于谨慎！应该先停止泄露，法律咨询可以并行进行。',
                            score: 10,
                            correct: false,
                            nextStep: 1
                        },
                        {
                            text: '立即通知所有客户',
                            feedback: '过于急躁！应该先确认泄露范围和原因，然后制定通知策略。',
                            score: 5,
                            correct: false,
                            nextStep: 1
                        }
                    ]
                },
                {
                    title: '影响评估 - 确定泄露范围',
                    description: '评估数据泄露的具体影响',
                    choices: [
                        {
                            text: '详细分析泄露的数据类型和数量',
                            feedback: '必要步骤！准确的影响评估是制定后续应对策略的基础。',
                            score: 25,
                            correct: true,
                            nextStep: 2
                        },
                        {
                            text: '假设所有数据都已泄露',
                            feedback: '过于保守，可能导致不必要的恐慌和成本。应该进行精确评估。',
                            score: 10,
                            correct: false,
                            nextStep: 2
                        },
                        {
                            text: '只关注最敏感的数据',
                            feedback: '不够全面，法律要求可能涉及所有个人数据，需要全面评估。',
                            score: 15,
                            correct: false,
                            nextStep: 2
                        }
                    ]
                },
                {
                    title: '法律合规 - 履行报告义务',
                    description: '按照法律要求进行报告',
                    choices: [
                        {
                            text: '在72小时内向监管机构报告',
                            feedback: '严格合规！按法规要求及时报告重大数据泄露。',
                            score: 25,
                            correct: true,
                            nextStep: 3
                        },
                        {
                            text: '等待调查完成再报告',
                            feedback: '违反法律要求！大多数法规要求在发现后立即报告。',
                            score: 5,
                            correct: false,
                            nextStep: 3
                        },
                        {
                            text: '只在确认有实际损害时报告',
                            feedback: '理解错误！法律要求基于泄露风险而非实际损害进行报告。',
                            score: 10,
                            correct: false,
                            nextStep: 3
                        }
                    ]
                },
                {
                    title: '客户通知 - 告知受影响用户',
                    description: '制定客户通知策略',
                    choices: [
                        {
                            text: '及时向受影响客户发送详细通知',
                            feedback: '正确做法！透明的沟通有助于维护客户信任并满足法律要求。',
                            score: 20,
                            correct: true,
                            nextStep: 4
                        },
                        {
                            text: '只通知要求的客户',
                            feedback: '可能违反法律要求，大多数法规要求主动通知所有受影响个人。',
                            score: 10,
                            correct: false,
                            nextStep: 4
                        },
                        {
                            text: '通过媒体进行公开通知',
                            feedback: '可能造成不必要的恐慌。直接通知更个人化且更符合要求。',
                            score: 15,
                            correct: false,
                            nextStep: 4
                        }
                    ]
                },
                {
                    title: '后续改进 - 防范措施和改进',
                    description: '实施长期改进措施',
                    choices: [
                        {
                            text: '加强数据加密和访问控制',
                            feedback: '完美策略！技术改进是防止未来数据泄露的最有效方式。应急响应成功！',
                            score: 30,
                            correct: true,
                            nextStep: -1
                        },
                        {
                            text: '增加网络安全保险',
                            feedback: '有用但不能解决根本问题。技术防护更重要。',
                            score: 15,
                            correct: false,
                            nextStep: -1
                        },
                        {
                            text: '加强员工保密协议',
                            feedback: '法律措施有限，技术防护能够更直接地防止泄露。',
                            score: 10,
                            correct: false,
                            nextStep: -1
                        }
                    ]
                }
            ],
            lessons: [
                '快速止损是数据泄露响应的首要任务',
                '准确的影响评估指导后续决策',
                '法律合规要求严格的时间限制',
                '透明沟通有助于维护客户信任',
                '技术改进是长期防护的关键'
            ]
        }
    ]
};

// 用户进度数据（使用localStorage存储）
let userProgress = {
    completedAttacks: [],
    completedResponses: [],
    scores: {}
};

// 加载用户进度
function loadUserProgress() {
    const saved = localStorage.getItem('cyberSecurityProgress');
    if (saved) {
        userProgress = JSON.parse(saved);
    }
}

// 保存用户进度
function saveUserProgress() {
    localStorage.setItem('cyberSecurityProgress', JSON.stringify(userProgress));
} 