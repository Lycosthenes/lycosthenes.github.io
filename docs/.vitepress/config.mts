import { defineConfig } from 'vitepress'

export default defineConfig({
  lang: 'zh-CN',
  title: 'Lycosthenes',
  description: '面向漫长直播回放的游戏时间轴导览与 AI 自动分段索引平台',
  cleanUrls: true,
  lastUpdated: true,

  themeConfig: {
    siteTitle: 'Lycosthenes',
    nav: [
      { text: '部署指南', link: '/guide/quick-start' },
      { text: '操作手册', link: '/usage/viewer-and-userscript' },
      { text: 'AI 与告警', link: '/guide/ai-engine' },
      { text: '注意细节', link: '/notes/pitfalls-and-details' },
      { text: '常见问答', link: '/faq' },
      {
        text: '生态链接',
        items: [
          { text: 'GitHub 核心主仓', link: 'https://github.com/Lycosthenes/lycosthenes' },
          { text: '安装油猴伴侣脚本 (GreasyFork)', link: 'https://greasyfork.org/zh-CN/scripts/612554' },
          { text: '油猴脚本源码仓', link: 'https://github.com/Lycosthenes/userscript' },
          { text: 'Lycosthenes 组织主页', link: 'https://github.com/Lycosthenes' },
        ],
      },
    ],

    sidebar: [
      {
        text: '部署与基础配置',
        collapsed: false,
        items: [
          { text: 'Docker 快速部署', link: '/guide/quick-start' },
          { text: '数据源配置与同步机制', link: '/guide/sources-and-sync' },
          { text: '数据持久化、备份与升级', link: '/guide/backup-and-upgrade' },
          { text: '双端口隔离与公网反代安全', link: '/guide/admin-security' },
        ],
      },
      {
        text: '使用与操作手册',
        collapsed: false,
        items: [
          { text: '观众使用与油猴伴侣脚本', link: '/usage/viewer-and-userscript' },
          { text: '雪碧图打标工作台指南', link: '/usage/workbench-tagging' },
          { text: '帮认游戏、身份与信任共识', link: '/usage/identify-and-crowdsourcing' },
          { text: '站长后台 6 大工作区全解', link: '/usage/admin-operations' },
        ],
      },
      {
        text: 'AI 识别与告警体系',
        collapsed: false,
        items: [
          { text: 'AI 多引擎与 External 协议', link: '/guide/ai-engine' },
          { text: '三维度预算护栏与告警中心', link: '/guide/quota-alerts' },
        ],
      },
      {
        text: '细节、避坑与问答',
        collapsed: false,
        items: [
          { text: '注意细节与避坑清单', link: '/notes/pitfalls-and-details' },
          { text: '常见问题 FAQ', link: '/faq' },
        ],
      },
    ],

    search: {
      provider: 'local',
      options: {
        translations: {
          button: {
            buttonText: '搜索文档',
            buttonAriaLabel: '搜索文档',
          },
          modal: {
            noResultsText: '未找到相关内容',
            resetButtonTitle: '清除搜索条件',
            footer: {
              selectText: '选择',
              navigateText: '切换',
              closeText: '关闭',
            },
          },
        },
      },
    },

    outline: {
      level: [2, 3],
      label: '本页导航',
    },

    docFooter: {
      prev: '上一篇',
      next: '下一篇',
    },

    lastUpdated: {
      text: '最后更新于',
    },

    editLink: {
      pattern: 'https://github.com/Lycosthenes/lycosthenes.github.io/edit/main/docs/:path',
      text: '在 GitHub 上改进此页文档',
    },

    returnToTopLabel: '回到顶部',
    sidebarMenuLabel: '目录菜单',
    darkModeSwitchLabel: '主题切换',

    socialLinks: [
      { icon: 'github', link: 'https://github.com/Lycosthenes/lycosthenes' },
    ],

    footer: {
      message: 'Released under the AGPL-3.0 License.',
      copyright: 'Copyright © 2026 Lycosthenes Contributors',
    },
  },
})
