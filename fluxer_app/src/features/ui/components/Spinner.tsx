// SPDX-License-Identifier: AGPL-3.0-or-later

import styles from '@app/features/ui/components/Spinner.module.css';
import {Trans} from '@lingui/react/macro';
import {clsx} from 'clsx';
import {observer} from 'mobx-react-lite';

export const SpinnerSize = Object.freeze({
	SMALL: 'small',
	MEDIUM: 'medium',
	LARGE: 'large',
} as const);

export type SpinnerSize = (typeof SpinnerSize)[keyof typeof SpinnerSize];

interface SpinnerProps {
	className?: string;
	size?: SpinnerSize;
}

export function SpinnerGlyph({size = 'medium'}: Pick<SpinnerProps, 'size'>) {
	return (
		<svg
			className={clsx(styles.spinnerInner, styles[size])}
			viewBox="0 0 16 16"
			aria-hidden="true"
			data-flx="ui.spinner.spinner-inner"
		>
			<circle className={styles.arc} cx="8" cy="8" r="7" pathLength="100" data-flx="ui.spinner.spinner-item" />
		</svg>
	);
}

export const Spinner = observer(function Spinner({className, size}: SpinnerProps) {
	return (
		<span className={clsx(styles.spinner, className)} role="status" data-flx="ui.spinner.spinner">
			<SpinnerGlyph size={size} data-flx="ui.spinner.spinner-glyph" />
			<span className={styles.srOnly} data-flx="ui.spinner.sr-only">
				<Trans>Loading…</Trans>
			</span>
		</span>
	);
});
