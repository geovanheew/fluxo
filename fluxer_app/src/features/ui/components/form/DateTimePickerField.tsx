// SPDX-License-Identifier: AGPL-3.0-or-later

import {createNamedLoadableComponent} from '@app/features/platform/components/loadable/LoadableComponent';
import {PASSWORD_MANAGER_IGNORE_ATTRIBUTES} from '@app/features/platform/utils/PasswordManagerAutocomplete';
import {remFromPx} from '@app/features/theme/layout/RemFromPx';
import styles from '@app/features/ui/components/form/DateTimePickerField.module.css';
import picker from '@app/features/ui/components/form/PickerField.module.css';
import FocusRing from '@app/features/ui/focus_ring/FocusRing';
import {getDateFormatter} from '@fluxer/date_utils/src/DateFormatterCache';
import {msg} from '@lingui/core/macro';
import {useLingui} from '@lingui/react/macro';
import {CalendarBlankIcon} from '@phosphor-icons/react';
import {clsx} from 'clsx';
import type React from 'react';
import {useCallback, useId, useMemo, useState} from 'react';
import {Button, Dialog, DialogTrigger, Popover} from 'react-aria-components';
import type {DayPicker as DayPickerComponent} from 'react-day-picker';

const SELECT_A_DATE_AND_TIME_DESCRIPTOR = msg({
	message: 'Select a date and time',
	comment: 'Form placeholder for a date and time field.',
});
export const DATE_AND_TIME_DESCRIPTOR = msg({
	message: 'Date and time',
	comment: 'Form field label for a date and time value.',
});
const OPEN_DATE_PICKER_DESCRIPTOR = msg({
	message: 'Open date picker',
	comment: 'Accessible label for the button that opens the date picker.',
});
const DATE_PICKER_DESCRIPTOR = msg({
	message: 'Date picker',
	comment: 'Accessible label for the date picker dialog.',
});
const TIME_DESCRIPTOR = msg({
	message: 'Time',
	comment: 'Form field label for a time value.',
});

type DayPickerProps = React.ComponentProps<typeof DayPickerComponent>;

function DayPickerLoading() {
	return (
		<div
			className={styles.rdpRoot}
			style={{width: 'calc(var(--rdp-day-size) * 7)', height: 'calc(var(--rdp-day-size) * 7 + 1.75rem)'}}
			aria-hidden={true}
			data-flx="ui.form.date-time-picker-field.day-picker-loading"
		/>
	);
}

const DayPicker = createNamedLoadableComponent<DayPickerProps>({
	displayName: 'DayPicker',
	LoadingComponent: DayPickerLoading,
	load: async () => (await import('react-day-picker')).DayPicker,
});

interface DateTimePickerFieldProps {
	label?: string;
	description?: string;
	value: Date | null;
	onChange: (date: Date | null) => void;
	minDate?: Date;
	maxDate?: Date;
	disabled?: boolean;
	error?: string;
	className?: string;
}

function formatDisplayDate(locale: string, date: Date | null): string {
	if (!date) {
		return '';
	}
	return getDateFormatter(locale, {dateStyle: 'medium', timeStyle: 'short'}).format(date);
}

function toTimeString(date: Date): string {
	return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export const DateTimePickerField: React.FC<DateTimePickerFieldProps> = (props) => {
	const {i18n} = useLingui();
	const {label, description, value, onChange, minDate, maxDate, disabled, error, className} = props;
	const id = useId();
	const descriptionId = `${id}-description`;
	const errorId = `${id}-error`;
	const [popoutOpen, setPopoutOpen] = useState(false);
	const displayValue = useMemo(() => formatDisplayDate(i18n.locale, value), [i18n.locale, value]);
	const timeValue = useMemo(() => (value ? toTimeString(value) : '00:00'), [value]);
	const commitDate = useCallback(
		(date: Date) => {
			if (minDate && date < minDate) onChange(minDate);
			else if (maxDate && date > maxDate) onChange(maxDate);
			else onChange(date);
		},
		[minDate, maxDate, onChange],
	);
	const handleDaySelect = useCallback(
		(selected: Date | undefined) => {
			if (!selected) {
				return;
			}
			const current = value ?? new Date();
			const merged = new Date(selected);
			merged.setHours(current.getHours(), current.getMinutes(), 0, 0);
			commitDate(merged);
		},
		[value, commitDate],
	);
	const handleTimeChange = useCallback(
		(event: React.ChangeEvent<HTMLInputElement>) => {
			const timeStr = event.target.value;
			if (!timeStr) {
				return;
			}
			const [hours, minutes] = timeStr.split(':').map(Number);
			const current = value ?? new Date();
			const updated = new Date(current);
			updated.setHours(hours, minutes, 0, 0);
			commitDate(updated);
		},
		[value, commitDate],
	);
	const disabledMatcher = useMemo(() => {
		const matchers: Array<{before: Date} | {after: Date}> = [];
		if (minDate) {
			matchers.push({before: minDate});
		}
		if (maxDate) {
			matchers.push({after: maxDate});
		}
		return matchers;
	}, [minDate, maxDate]);
	const calendarClassNames = useMemo(
		() => ({
			root: styles.rdpRoot,
			months: styles.rdpMonths,
			month: styles.rdpMonth,
			nav: styles.rdpNav,
			month_caption: styles.rdpMonthCaption,
			caption_label: styles.rdpCaptionLabel,
			button_previous: styles.rdpButtonPrevious,
			button_next: styles.rdpButtonNext,
			chevron: styles.rdpChevron,
			month_grid: styles.rdpMonthGrid,
			weekday: styles.rdpWeekday,
			day: styles.rdpDay,
			day_button: styles.rdpDayButton,
			today: styles.rdpToday,
			selected: styles.rdpSelected,
			outside: styles.rdpOutside,
			disabled: styles.rdpDisabled,
			hidden: styles.rdpHidden,
		}),
		[],
	);
	return (
		<FocusRing within={true} offset={-2} enabled={!disabled} data-flx="ui.form.date-time-picker-field.focus-ring">
			<fieldset className={clsx(picker.fieldset, className)} data-flx="ui.form.date-time-picker-field.fieldset">
				{label && (
					<label htmlFor={id} className={picker.label} data-flx="ui.form.date-time-picker-field.label">
						{label}
					</label>
				)}
				<div className={picker.inputContainer} data-flx="ui.form.date-time-picker-field.input-container">
					<DialogTrigger
						isOpen={popoutOpen}
						onOpenChange={setPopoutOpen}
						data-flx="ui.form.date-time-picker-field.dialog-trigger"
					>
						<Button
							id={id}
							className={clsx(picker.inputWrapper, styles.calendarButton)}
							aria-label={label ?? i18n._(OPEN_DATE_PICKER_DESCRIPTOR)}
							aria-describedby={[`${id}-value`, description && descriptionId, error && errorId]
								.filter(Boolean)
								.join(' ')}
							aria-invalid={!!error}
							isDisabled={disabled}
							data-flx="ui.form.date-time-picker-field.calendar-button"
						>
							<span
								id={`${id}-value`}
								className={clsx(styles.value, !value && styles.placeholder)}
								data-flx="ui.form.date-time-picker-field.value"
							>
								{displayValue || i18n._(SELECT_A_DATE_AND_TIME_DESCRIPTOR)}
							</span>
							<CalendarBlankIcon
								size={remFromPx(18)}
								aria-hidden="true"
								data-flx="ui.form.date-time-picker-field.calendar-blank-icon"
							/>
						</Button>
						<Popover
							placement="bottom start"
							offset={8}
							className={picker.popover}
							data-flx="ui.form.date-time-picker-field.popover"
						>
							<Dialog
								className={picker.dialog}
								aria-label={i18n._(DATE_PICKER_DESCRIPTOR)}
								data-flx="ui.form.date-time-picker-field.dialog"
							>
								<div className={styles.calendarContainer} data-flx="ui.form.date-time-picker-field.calendar-container">
									<DayPicker
										mode="single"
										selected={value ?? undefined}
										onSelect={handleDaySelect}
										startMonth={minDate}
										endMonth={maxDate}
										disabled={disabledMatcher}
										defaultMonth={value ?? undefined}
										showOutsideDays={true}
										classNames={calendarClassNames}
										data-flx="ui.form.date-time-picker-field.day-picker.day-select"
									/>
									<div className={styles.timeRow} data-flx="ui.form.date-time-picker-field.time-row">
										<label
											className={styles.timeLabel}
											htmlFor={`${id}-time`}
											data-flx="ui.form.date-time-picker-field.time-label"
										>
											{i18n._(TIME_DESCRIPTOR)}
										</label>
										<input
											id={`${id}-time`}
											type="time"
											data-flx="ui.form.date-time-picker-field.rdp-time-input.time-change"
											{...PASSWORD_MANAGER_IGNORE_ATTRIBUTES}
											className={styles.timeInput}
											value={timeValue}
											onChange={handleTimeChange}
										/>
									</div>
								</div>
							</Dialog>
						</Popover>
					</DialogTrigger>
					{description && (
						<p id={descriptionId} className={picker.description} data-flx="ui.form.date-time-picker-field.description">
							{description}
						</p>
					)}
					{error && (
						<p
							id={errorId}
							role="alert"
							className={picker.errorText}
							data-flx="ui.form.date-time-picker-field.error-text"
						>
							{error}
						</p>
					)}
				</div>
			</fieldset>
		</FocusRing>
	);
};
