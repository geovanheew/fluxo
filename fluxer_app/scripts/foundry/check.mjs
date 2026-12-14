// SPDX-License-Identifier: AGPL-3.0-or-later

import assert from 'node:assert/strict';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {rspack} from '@rspack/core';
import {chromium} from 'playwright-core';

const origin = 'http://localhost:4897';

async function buildGallery(directory) {
	process.env.NODE_ENV = 'production';
	const {default: makeConfig} = await import('../../rspack.config.mjs');
	const config = makeConfig();
	config.output.path = directory;
	config.resolve.alias = {
		'@app/features/auth/components/pages/LoginPage$': join(import.meta.dirname, 'Gallery.tsx'),
		...config.resolve.alias,
	};
	await new Promise((resolve, reject) => {
		rspack(config, (error, stats) => {
			if (error) reject(error);
			else if (stats.hasErrors()) reject(new Error(stats.toString({all: false, errors: true})));
			else resolve();
		});
	});
}

// Keep instance discovery, assets and requests entirely local, including on an authenticated development machine.
async function serveGallery(page, directory) {
	const html = await readFile(join(directory, 'auth-index.html'), 'utf8');
	const api = `${origin}/api`;
	const instance = {
		api_code_version: 1,
		codename: 'tungsten',
		endpoints: {
			api,
			api_client: api,
			api_public: api,
			api_transport: api,
			webapp: origin,
			invite: origin,
			gift: origin,
			admin: origin,
			docs: origin,
			marketing: origin,
			upload_relay: origin,
			static_cdn: origin,
			media: `${origin}/media`,
			gateway: origin.replace('http:', 'ws:'),
		},
		features: {
			self_hosted: true,
			emails_enabled: true,
			identifier_first: false,
			voice_enabled: false,
			stripe_enabled: false,
			presigned_attachment_uploads: false,
		},
		gif: {provider: 'test', display_name: 'Test', attribution_required: false},
		services: {gif_enabled: false, youtube_enabled: false, bluesky_enabled: false},
		community: {single_community: false, direct_messages_disabled: false},
		limits: {traitDefinitions: [], rules: []},
		registration: {mode: 'open', admin_registration_urls_enabled: false},
		push: {public_vapid_key: null},
		app_public: {
			branding: {
				product_name: 'Fluxer',
				theme_color: null,
				icon_url: null,
				logo_url: null,
				symbol_url: null,
				wordmark_url: null,
				favicon_url: null,
			},
			setup: {configured: true, admin_url: origin},
			legal: {terms_url: null, privacy_url: null},
			registration: {collect_date_of_birth: false},
		},
	};
	await page.route('**/*', (route) => {
		const url = new URL(route.request().url());
		if (url.origin !== origin) return route.abort();
		if (url.pathname.endsWith('/.well-known/fluxer')) return route.fulfill({json: instance});
		if (url.pathname === '/api/ip') return route.fulfill({json: {country_code: 'CH', region_code: 'ZH'}});
		if (route.request().resourceType() === 'document') {
			return route.fulfill({
				contentType: 'text/html',
				body: html.replaceAll(/\{\{(?:MEDIA|STATIC_CDN)_ENDPOINT\}\}/g, origin),
			});
		}
		const root = url.pathname.startsWith('/emoji/') ? join(import.meta.dirname, '../../../fluxer_static') : directory;
		return route.fulfill({path: join(root, url.pathname)});
	});
}

const directory = await mkdtemp(join(tmpdir(), 'fluxer-gallery-'));
try {
	await buildGallery(directory);
	const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
	try {
		for (const layout of ['dark', 'light', 'mobile', 'rtl']) {
			const mobile = layout === 'mobile';
			const page = await browser.newPage({
				viewport: {width: mobile ? 360 : 1200, height: 900},
				hasTouch: mobile,
				serviceWorkers: 'block',
				locale: 'en-US',
				colorScheme: layout === 'light' ? 'light' : 'dark',
				reducedMotion: layout === 'light' ? 'reduce' : 'no-preference',
			});
			page.setDefaultTimeout(10000);
			const errors = [];
			page.on('pageerror', (error) => errors.push(error.message));
			const theme = layout === 'light' ? 'light' : 'dark';

			await serveGallery(page, directory);
			await page.goto(`${origin}/login?${layout}`);
			await page.locator('#buttons-content').waitFor();
			await page.evaluate((theme) => {
				const root = document.documentElement;
				root.classList.remove('theme-dark', 'theme-light', 'theme-coal', 'theme-dark_legacy');
				root.classList.add(`theme-${theme}`);
			}, theme);
			await checkGallery(page, mobile, layout === 'rtl');
			assert(await page.locator(`html.theme-${theme}`).count());
			assert.deepEqual(errors, []);
			await page.close();
			console.log(`Foundry gallery passed (${layout})`);
		}
	} finally {
		await browser.close();
	}
} finally {
	await rm(directory, {recursive: true, force: true});
}

async function checkGallery(page, mobile, rtl) {
	const role = (type, name) => page.getByRole(type, {name, exact: true});
	const button = (name) => role('button', name);
	const slider = (name) => role('slider', name);
	const key = (name) => page.keyboard.press(name);
	const checked = async (control, value) => assert.equal(await control.getAttribute('aria-checked'), String(value));
	const toggle = async (id, expanded) => {
		const section = page.locator(`#${id}`);
		const header = section.locator('button[aria-expanded]').first();
		await header.click();
		await page.locator(`#${id}-content`).waitFor({state: expanded ? 'visible' : 'detached'});
		assert.equal(await header.getAttribute('aria-expanded'), String(expanded));
		assert(await section.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
	};
	await button('Primary').waitFor();
	const busy = button('Submitting');
	assert(await busy.evaluate((el) => getComputedStyle(el).getPropertyValue('--control-size-sm').trim().length > 0));
	const arc = busy.locator('circle');
	await arc.waitFor();
	if (await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)) {
		assert.equal(await arc.evaluate((el) => getComputedStyle(el).animationName), 'none');
	}
	if (rtl) {
		await page.evaluate(() => {
			document.documentElement.dir = 'rtl';
		});
	}
	assert.equal(await button('Buttons').count(), 1);
	assert(await button('Primary (disabled)').isDisabled());
	assert.equal(await busy.getAttribute('aria-busy'), 'true');
	await button('Primary').press('Enter');
	const toast = page.getByText('Primary button clicked.');
	await toast.click();
	await toast.waitFor({state: 'hidden'});
	await toggle('buttons', false);

	await toggle('inputs', true);
	const password = page.getByLabel('Password', {exact: true});
	await password.fill('example');
	await password.press('Tab');
	await key('Space');
	assert.equal(await password.getAttribute('type'), 'text');
	await key('Enter');
	assert.equal(await password.getAttribute('type'), 'password');
	assert.equal(await password.inputValue(), 'example');
	assert.equal(await role('textbox', 'With error').getAttribute('aria-invalid'), 'true');
	await role('textbox', 'About you').fill('Hello');
	await page.getByText('5/280').waitFor();
	const date = button('Date and time');
	await date.click();
	const calendar = role('dialog', 'Date picker');
	await calendar.getByText('15', {exact: true}).click();
	await calendar.locator('input[type=time]').fill('14:20');
	await key('Escape');
	await calendar.waitFor({state: 'hidden'});
	assert.match(await date.textContent(), /15.*(14|2):20/);

	const edit = page.locator('[data-flx="ui.inline-edit.idle-button.start-edit"]');
	for (const [action, expected] of [
		['Escape', 'Editable text'],
		['Enter', 'Edited'],
		['Tab', 'Saved'],
	]) {
		await edit.click();
		const editor = page.locator('[contenteditable="plaintext-only"]:focus');
		await editor.fill(action === 'Tab' ? 'Saved' : 'Edited');
		await key(action);
		assert.equal(await edit.textContent(), expected);
	}
	const color = role('textbox', 'Primary accent color');
	await color.fill('#123456zz');
	await color.press('Enter');
	assert.equal(await color.getAttribute('aria-invalid'), 'true');
	await key('Escape');
	assert.equal(await color.inputValue(), '#3B82F6');
	await color.fill('#abc');
	await key('Enter');
	assert.equal(await color.inputValue(), '#AABBCC');
	await button('Open color picker').first().click();
	await slider('Hue').press('ArrowRight');
	await button('Reset').click();
	await role('dialog', 'Color picker').waitFor({state: 'hidden'});
	assert.equal(await color.inputValue(), '#3B82F6');
	const dimensions = (el) => {
		const style = getComputedStyle(el);
		return [style.height, style.borderRadius];
	};
	const field = await password.evaluate(dimensions);
	assert.deepEqual(await color.locator('..').evaluate(dimensions), field);
	assert.deepEqual(await date.evaluate(dimensions), field);
	await toggle('inputs', false);

	await toggle('selections', true);
	const size = role('combobox', 'Size selection');
	const widths = await role('radiogroup', 'Size selection')
		.locator('button')
		.evaluateAll((nodes) => nodes.map((node) => node.clientWidth));
	assert.equal(widths.length, 4);
	assert(Math.max(...widths) - Math.min(...widths) <= 1);
	await role('radio', 'Medium').press(rtl ? 'ArrowLeft' : 'ArrowRight');
	assert.equal(await size.inputValue(), 'Large');
	await size.click();
	await role('option', 'Small').click();
	await checked(role('radio', 'Small'), true);
	await role('switch', 'Enable notifications').press('Space');
	await checked(role('switch', 'Enable notifications'), false);
	await role('checkbox', 'Interactive checkbox').press('Space');
	await checked(role('checkbox', 'Round style checkbox'), true);
	await role('radio', 'First option').press('ArrowDown');
	await checked(role('radio', 'Second option'), true);
	const standard = slider('Standard slider with markers');
	await page.locator('#selections').getByRole('button', {name: '25%', exact: true}).first().click();
	assert.equal(await standard.inputValue(), '25');
	await key('End');
	assert.equal(await standard.inputValue(), '100');
	await key('Home');
	assert.equal(await standard.inputValue(), '0');
	await button('Reset slider to default value').click();
	assert.equal(await standard.inputValue(), '42');
	await slider('Slider with step values').press('ArrowUp');
	assert.equal(await slider('Slider with step values').inputValue(), '55');
	assert(await slider('Disabled slider').isDisabled());
	await toggle('selections', false);
	await button('Remove filter').press('Enter');
	const chip = button('From Alex');
	assert.equal(await chip.getAttribute('aria-pressed'), 'false');
	assert(await chip.evaluate((element) => element === document.activeElement));
	const previews = role('checkbox', 'Previews');
	assert.equal(await previews.getAttribute('aria-checked'), 'mixed');
	await previews.press('Space');
	await checked(previews, true);
	await role('tab', 'All').press(rtl ? 'ArrowLeft' : 'ArrowRight');
	assert.equal(await role('tab', 'Unread').getAttribute('aria-selected'), 'true');
	await button('50').click();
	assert.equal(await slider('Uneven scale').inputValue(), '50');
	const track = page.locator('[data-flx="ui.slider.base-slider.track"]').last();
	await track.scrollIntoViewIfNeeded();
	const bounds = await track.boundingBox();
	await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 4);
	assert(Math.abs(Number(await slider('Media volume').inputValue()) - 75) <= 1);

	await toggle('overlays', true);
	const top = button('Top tooltip');
	if (mobile) {
		await top.dispatchEvent('touchstart', {touches: []});
		await page.getByText('Top tooltip', {exact: true}).click();
		await top.dispatchEvent('touchend', {touches: []});
	} else {
		await top.hover();
		await page.getByRole('tooltip').first().waitFor();
	}
	await button('Error').click();
	await page.getByText('Something went wrong.').click();
	await button('Open menu').click();
	const checkbox = role(mobile ? 'checkbox' : 'menuitemcheckbox', 'Enable extra option');
	await checkbox.click();
	await checked(checkbox, false);
	const mode = role(mobile ? 'radio' : 'menuitemradio', 'Mode B');
	await mode.click();
	await checked(mode, true);
	await slider('Opacity').press('ArrowRight');
	assert.equal(await slider('Opacity').inputValue(), rtl ? '41' : '43');
	if (mobile) await button('More actions').click();
	else await role('menuitem', 'More actions').hover();
	await page.getByText('Duplicate', {exact: true}).click();
	await page.getByText('Duplicate', {exact: true}).waitFor({state: 'hidden'});
	await toggle('overlays', false);

	await toggle('indicators', true);
	await page.getByText('99+', {exact: true}).first().waitFor();
	await toggle('indicators', false);
	await toggle('status', true);
	await button('Primary action').waitFor();
	await toggle('status', false);
	await toggle('markdown', true);
	await page.getByRole('article').first().waitFor();
	assert((await page.getByRole('article').count()) > 10);
}
