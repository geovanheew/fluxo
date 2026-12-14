// SPDX-License-Identifier: AGPL-3.0-or-later

import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import postcss from 'postcss';

const check = process.argv.includes('--check');

function syncFile(file: string, value: string | Buffer): void {
	if (!check) {
		writeFileSync(file, value);
	} else if (!readFileSync(file).equals(Buffer.from(value))) {
		throw new Error(`${file} differs from Foundry. Run pnpm import:foundry.`);
	}
}

const source = resolve(import.meta.dirname, '../../foundry/styles');
const app = resolve(import.meta.dirname, '../src');
// Only import the solid roles used by Fluxer. Keep resets, pointer detection and the cascade local.
const roles = [
	'primary',
	'on-primary',
	'secondary-container',
	'on-secondary-container',
	'surface',
	'surface-faint',
	'dialog-surface',
	'menu-surface',
	'surface-subtle',
	'surface-muted',
	'surface-active',
	'on-surface',
	'inverse-surface',
	'inverse-on-surface',
	'green',
	'on-green',
	'outline',
	'red',
];

function declarations(file: string, selector: string) {
	const variables = new Map<string, string>();
	const css = postcss.parse(readFileSync(join(source, file), 'utf8'));
	css.walkRules(selector, (rule) => {
		rule.walkDecls((decl) => {
			variables.set(decl.prop, decl.value);
		});
	});
	if (!variables.size) throw new Error(`Missing ${selector} in ${file}`);
	return variables;
}

function colors(variables: Map<string, string>) {
	return Object.fromEntries(
		roles.map((role) => {
			const reference = variables.get(`--color-${role}`)?.match(/^var\((--palette-[\w-]+)\)$/);
			const hex = reference && variables.get(reference[1]);
			if (!hex || !/^#(?:[\da-f]{3}|[\da-f]{6})$/.test(hex)) throw new Error(`Unsupported Foundry color: ${role}`);
			return [role, hex.length === 4 ? hex.replace(/[\da-f]/g, '$&$&') : hex];
		}),
	);
}

const light = declarations('base/foundation.css', ':root');
const dark = new Map([...light, ...declarations('themes/dark.css', "[data-theme='dark']")]);

function foundationValue(name: string, format: RegExp): string {
	const value = light.get(`--${name}`)?.replace(/\s+/g, '');
	if (!value || !format.test(value)) throw new Error(`Unsupported Foundry token: ${name}`);
	return value;
}

function rem(name: string): string {
	const px = foundationValue(name, /^\d+px$/);
	return `${Number.parseInt(px, 10) / 16}rem`;
}

const duration = /^\d+(?:\.\d+)?m?s$/;
const easing = /^linear\([0-9.,-]+\)$/;

const tokens = {
	dark: colors(dark),
	light: colors(light),
	radius: {row: rem('radius-rs'), menu: rem('radius-sm'), control: rem('radius-md'), dialog: rem('radius-lg')},
	control: {
		small: rem('control-size-sm'),
		medium: rem('control-size-md'),
		large: rem('control-size-lg'),
		disabled: foundationValue('opacity-disabled', /^0\.\d+$/),
	},
	motion: {
		effects: foundationValue('motion-effects-fast', duration),
		effectsCurve: foundationValue('ease-effects-fast', easing),
		spatial: foundationValue('motion-spatial-fast', duration),
		spatialCurve: foundationValue('ease-spatial-fast', easing),
		arc: foundationValue('motion-loop-arc', duration),
	},
};
syncFile(join(app, 'features/theme/utils/FoundryTokens.json'), `${JSON.stringify(tokens, null, '\t')}\n`);

const fonts = join(app, 'app/fonts/roboto-flex');
if (!check) mkdirSync(fonts, {recursive: true});
const faces = readFileSync(join(source, 'base/fonts.css'), 'utf8').replaceAll('../fonts/', './');
for (const [, file] of faces.matchAll(/url\('\.\/(roboto-flex-[a-z]+\.woff2)'\)/g)) {
	syncFile(join(fonts, file), readFileSync(join(source, 'fonts', file)));
}
syncFile(
	join(fonts, 'OFL.txt'),
	readFileSync(join(source, 'fonts/roboto-flex-OFL.txt'), 'utf8').replaceAll('\r\n', '\n'),
);
syncFile(join(fonts, 'faces.css'), faces.replaceAll('    ', '\t'));
