// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

const REPO = 'https://github.com/receptron/centaur';

export default defineConfig({
	site: 'https://receptron.github.io',
	base: '/centaur',
	integrations: [
		starlight({
			title: 'Centaur',
			description: 'Build software fast AND correct — a human, Claude and Codex playing as one team.',
			defaultLocale: 'root',
			locales: {
				root: { label: 'English', lang: 'en' },
				ja: { label: '日本語', lang: 'ja' },
			},
			social: [{ icon: 'github', label: 'GitHub', href: REPO }],
			editLink: { baseUrl: `${REPO}/edit/main/site/` },
			sidebar: [
				{
					label: 'Start here',
					translations: { ja: 'はじめに' },
					items: [
						{ label: 'Getting started', translations: { ja: 'はじめ方' }, slug: 'getting-started' },
						{ label: 'Why it works', translations: { ja: 'なぜ効くのか' }, slug: 'why' },
					],
				},
				{
					label: 'Use it',
					translations: { ja: '使う' },
					items: [
						{ label: '/godmode and /mortal', translations: { ja: '/godmode と /mortal' }, slug: 'godmode' },
						{ label: 'Rules', translations: { ja: '規則' }, slug: 'rules' },
						{ label: 'Skills', translations: { ja: 'スキル' }, slug: 'skills' },
						{ label: 'FAQ', translations: { ja: 'よくある質問' }, slug: 'faq' },
					],
				},
			],
		}),
	],
});
