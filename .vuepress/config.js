const {
    description
} = require('../package')

module.exports = {
    title: 'OpenCore 安装指南',
    head: [
        ['meta', {
            name: 'theme-color',
            content: '#3eaf7c'
        }],
        ['meta', {
            name: 'apple-mobile-web-app-capable',
            content: 'yes'
        }],
        ['meta', {
            name: 'apple-mobile-web-app-status-bar-style',
            content: 'black'
        }],
        ["link", {
            rel: "'stylesheet",
            href: "/styles/website.css"
        },]
    ],
    base: '/OpenCore-Install-Guide/',

    watch: {
        $page(newPage, oldPage) {
            if (newPage.key !== oldPage.key) {
                requestAnimationFrame(() => {
                    if (this.$route.hash) {
                        const element = document.getElementById(this.$route.hash.slice(1));

                        if (element && element.scrollIntoView) {
                            element.scrollIntoView();
                        }
                    }
                });
            }
        }
    },

    markdown: {
        extendMarkdown: md => {
            md.use(require('markdown-it-multimd-table'), {
                rowspan: true,
            });
        }
    },

    theme: 'vuepress-theme-succinct',
    globalUIComponents: [
        'ThemeManager'
    ],

    themeConfig: {
        lastUpdated: true,
        repo: 'https://github.com/dortania/OpenCore-Install-Guide',
        editLinks: true,
        editLinkText: '帮助我们改进本页！',
        logo: '/homepage.png',
        nav: [{
            text: 'Dortania 指南',
            items: [{
                text: '主站',
                link: 'https://dortania.github.io/'
            },
            {
                text: 'ACPI 入门',
                link: 'https://dortania.github.io/Getting-Started-With-ACPI/'
            },
            {
                text: 'OpenCore 安装后配置',
                link: 'https://dortania.github.io/OpenCore-Post-Install/'
            },
            {
                text: 'OpenCore 多系统启动',
                link: 'https://dortania.github.io/OpenCore-Multiboot/'
            },
            {
                text: 'GPU 选购指南',
                link: 'https://dortania.github.io/GPU-Buyers-Guide/'
            },
            {
                text: '无线网卡选购指南',
                link: 'https://dortania.github.io/Wireless-Buyers-Guide/'
            },
            {
                text: '避坑选购指南',
                link: 'https://dortania.github.io/Anti-Hackintosh-Buyers-Guide/'
            },
            ]
        },
        ],
        sidebar: [{
            title: '简介',
            collapsable: false,
            sidebarDepth: 1,
            children: [
                'prerequisites',
                'macos-limits',
                'find-hardware',
                'terminology',
                'why-oc',
            ]
        },
        {
            title: '制作 USB 启动盘',
            collapsable: false,
            sidebarDepth: 2,
            children: [{
                title: '创建 USB 启动盘',
                collapsable: true,
                path: '/installer-guide/',
                sidebarDepth: 1,
                children: [
                    '/installer-guide/mac-install',
                    '/installer-guide/windows-install',
                    '/installer-guide/linux-install',
                ],
            },
                '/installer-guide/opencore-efi',
                'ktext',
            ['https://dortania.github.io/Getting-Started-With-ACPI/', 'ACPI 入门（英文站）'],
                '/config.plist/',
            ]
        },
        {
            title: '配置',
            collapsable: false,
            children: [{
                title: 'Intel 台式机 config.plist',
                collapsable: true,
                sidebarDepth: 1,
                children: [
                    ['/config.plist/penryn', 'Penryn'],
                    ['/config.plist/clarkdale', 'Clarkdale'],
                    ['/config.plist/sandy-bridge', 'Sandy Bridge'],
                    ['/config.plist/ivy-bridge', 'Ivy Bridge'],
                    ['/config.plist/haswell', 'Haswell'],
                    ['/config.plist/skylake', 'Skylake'],
                    ['/config.plist/kaby-lake', 'Kaby Lake'],
                    ['/config.plist/coffee-lake', 'Coffee Lake'],
                    ['/config.plist/comet-lake', 'Comet Lake'],
                ]
            },
            {
                title: 'Intel 笔记本 config.plist',
                collapsable: true,
                sidebarDepth: 1,
                children: [
                    ['/config-laptop.plist/arrandale', 'Arrandale'],
                    ['/config-laptop.plist/sandy-bridge', 'Sandy Bridge'],
                    ['/config-laptop.plist/ivy-bridge', 'Ivy Bridge'],
                    ['/config-laptop.plist/haswell', 'Haswell'],
                    ['/config-laptop.plist/broadwell', 'Broadwell'],
                    ['/config-laptop.plist/skylake', 'Skylake'],
                    ['/config-laptop.plist/kaby-lake', 'Kaby Lake'],
                    ['/config-laptop.plist/coffee-lake', 'Coffee Lake 与 Whiskey Lake'],
                    ['/config-laptop.plist/coffee-lake-plus', 'Coffee Lake Plus 与 Comet Lake'],
                    ['/config-laptop.plist/icelake', 'Ice Lake'],
                ]
            },
            {
                title: 'Intel HEDT config.plist',
                collapsable: true,
                sidebarDepth: 1,
                children: [
                    '/config-HEDT/nehalem',
                    '/config-HEDT/ivy-bridge-e',
                    '/config-HEDT/haswell-e',
                    '/config-HEDT/broadwell-e',
                    '/config-HEDT/skylake-x',
                ]
            },
            {
                title: 'AMD 台式机 config.plist',
                collapsable: true,
                sidebarDepth: 1,
                children: [
                    '/AMD/fx',
                    '/AMD/zen',
                ]
            },
            ['/config.plist/security', 'Apple 安全启动']
            ]
        },
        {
            title: '安装',
            collapsable: false,
            children: [
                '/installation/installation-process',

            ]
        },
        {
            title: '故障排查',
            collapsable: false,
            children: [
                '/troubleshooting/troubleshooting',
                {
                    title: '',
                    collapsable: false,
                    children: [
                        '/troubleshooting/extended/opencore-issues',
                        '/troubleshooting/extended/kernel-issues',
                        '/troubleshooting/extended/userspace-issues',
                        '/troubleshooting/extended/post-issues',
                        '/troubleshooting/extended/misc-issues',

                    ]
                },
                '/troubleshooting/debug',
                '/troubleshooting/boot',
                '/troubleshooting/kernel-debugging',
            ]
        },
        {
            title: '安装后配置',
            collapsable: false,
            children: [
                ['https://dortania.github.io/OpenCore-Post-Install/', '安装后配置'],
                {
                    title: '通用',
                    collapsable: true,
                    sidebarDepth: 1,
                    children: [
                        ['https://dortania.github.io/OpenCore-Post-Install/universal/security', '安全与 FileVault'],
                        ['https://dortania.github.io/OpenCore-Post-Install/universal/audio', '修复音频'],
                        ['https://dortania.github.io/OpenCore-Post-Install/universal/oc2hdd', '无需 USB 启动'],
                        ['https://dortania.github.io/OpenCore-Post-Install/universal/update', '更新 OpenCore、kext 和 macOS'],
                        ['https://dortania.github.io/OpenCore-Post-Install/universal/drm', '修复 DRM'],
                        ['https://dortania.github.io/OpenCore-Post-Install/universal/iservices', '修复 iServices'],
                        ['https://dortania.github.io/OpenCore-Post-Install/universal/pm', '修复电源管理'],
                        ['https://dortania.github.io/OpenCore-Post-Install/universal/sleep', '修复睡眠'],
                        ['https://dortania.github.io/OpenCore-Post-Install/usb/', '修复 USB'],
                    ]
                },
                {
                    title: '笔记本专属',
                    collapsable: true,
                    children: [
                        ['https://dortania.github.io/OpenCore-Post-Install/laptop-specific/battery', '修复电池读数'],

                    ]
                },
                {
                    title: '外观与显示',
                    collapsable: true,
                    children: [
                        ['https://dortania.github.io/OpenCore-Post-Install/cosmetic/verbose', '修复分辨率与啰嗦模式'],
                        ['https://dortania.github.io/OpenCore-Post-Install/cosmetic/gui', '添加图形界面与开机提示音'],
                    ]
                },
                {
                    title: '多系统启动',
                    collapsable: true,
                    children: [
                        ['https://dortania.github.io/OpenCore-Multiboot/', 'OpenCore Multiboot'],
                        ['https://dortania.github.io/OpenCore-Post-Install/multiboot/bootstrap', '设置 LauncherOption'],
                        ['https://dortania.github.io/OpenCore-Post-Install/multiboot/bootcamp', '安装 Boot Camp'],
                    ]
                },
                {
                    title: '杂项',
                    collapsable: true,
                    children: [
                        ['https://dortania.github.io/OpenCore-Post-Install/misc/rtc', '修复 RTC'],
                        ['https://dortania.github.io/OpenCore-Post-Install/misc/msr-lock', '修复 CFG Lock'],
                        ['https://dortania.github.io/OpenCore-Post-Install/misc/nvram', '模拟 NVRAM'],
                    ]
                },
            ]
        },
        {
            title: '其他专题',
            collapsable: false,
            sidebarDepth: 2,
            children: [
                '/extras/kaslr-fix',
                '/extras/spoof',
                ['https://github.com/dortania/OpenCore-Install-Guide/tree/master/clover-conversion', 'Clover 迁移'],
                '/extras/smbios-support.md',
                
            ]
        },
        {
            title: '特定 macOS 版本',
            collapsable: false,
            children: [
                '/extras/tahoe',
            ]
        },
        {
            title: '杂项',
            collapsable: false,
            children: [
                'CONTRIBUTING',
                '/misc/credit',
            ]
        },
        ],
    },
    plugins: [
        '@vuepress/back-to-top',
        'vuepress-plugin-fulltext-search',
        ['@vuepress/medium-zoom',
            {
                selector: ".theme-succinct-content :not(a) > img",
                options: {
                    background: 'var(--bodyBgColor)'
                }
            }],
    ]
}