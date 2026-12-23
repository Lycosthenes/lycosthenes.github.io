import { defineConfig } from 'vitepress'

export default defineConfig({
  lang: 'zh-CN',
  title: 'Lycosthenes',
  description: '面向漫长直播回放的游戏时间轴导览与 AI 自动分段索引平台',
  cleanUrls: true,
  themeConfig: {
    nav: [
      { text: '快速开始', link: '/guide/quick-start' },
      { text: 'AI 识别引擎', link: '/guide/ai-engine' },
      { text: '额度与告警', link: '/guide/quota-alerts' },
      { text: '双端口安全', link: '/guide/admin-security' },
      { text: '油猴脚本', link: 'https://greasyfork.org/zh-CN/scripts/612554' },
    ],
    sidebar: [
      {
        text: '使用指南',
        items: [
          { text: 'Docker 快速部署', link: '/guide/quick-start' },
          { text: 'AI 多引擎与 External 协议', link: '/guide/ai-engine' },
          { text: '三维度预算护栏与告警中心', link: '/guide/quota-alerts' },
          { text: '双端口隔离与公网反代安全', link: '/guide/admin-security' },
        ],
      },
    ],
    socialLinks: [
      { icon: 'github', link: 'https://github.com/Lycosthenes/lycosthenes' },
    ],
    footer: {
      message: 'Released under the AGPL-3.0 License.',
      copyright: 'Copyright © 2026 Lycosthenes Contributors',
    },
  },
})
