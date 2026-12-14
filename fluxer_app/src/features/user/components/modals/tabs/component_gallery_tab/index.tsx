// SPDX-License-Identifier: AGPL-3.0-or-later

import {SettingsTabContainer, SettingsTabContent} from '@app/features/app/components/dialogs/shared/SettingsTabLayout';
import {StatusSlate} from '@app/features/app/components/dialogs/shared/StatusSlate';
import {COPY_LINK_DESCRIPTOR, SETTINGS_DESCRIPTOR} from '@app/features/i18n/utils/CommonMessageDescriptors';
import {Accordion} from '@app/features/ui/accordion/Accordion';
import {DataMenuRenderer} from '@app/features/ui/action_menu/DataMenuRenderer';
import * as ContextMenuCommands from '@app/features/ui/commands/ContextMenuCommands';
import {MenuBottomSheet, type MenuGroupType} from '@app/features/ui/menu_bottom_sheet/MenuBottomSheet';
import type {RadioOption} from '@app/features/ui/radio_group/RadioGroup';
import {isMobileExperienceEnabled} from '@app/features/ui/utils/MobileExperience';
import {ButtonsTab} from '@app/features/user/components/modals/tabs/component_gallery_tab/ComponentGalleryTabButtonsTab';
import {
	InputsTab,
	PRIMARY_ACCENT,
	SECONDARY_ACCENT,
} from '@app/features/user/components/modals/tabs/component_gallery_tab/ComponentGalleryTabInputsTab';
import {IndicatorsTab} from '@app/features/user/components/modals/tabs/component_gallery_tab/IndicatorsTab';
import {MarkdownTab} from '@app/features/user/components/modals/tabs/component_gallery_tab/MarkdownTab';
import {OverlaysTab} from '@app/features/user/components/modals/tabs/component_gallery_tab/OverlaysTab';
import {SelectionsTab} from '@app/features/user/components/modals/tabs/component_gallery_tab/SelectionsTab';
import {DELETE_DESCRIPTOR} from '@app/features/user/components/settings_utils/section_registry/SharedDescriptors';
import {MORE_ACTIONS_DESCRIPTOR} from '@app/features/user/utils/UserMessageDescriptors';
import {msg} from '@lingui/core/macro';
import {Trans, useLingui} from '@lingui/react/macro';
import {GearIcon, LinkSimpleIcon, ShareFatIcon, TrashIcon, WarningCircleIcon} from '@phosphor-icons/react';
import {observer, useLocalObservable} from 'mobx-react-lite';
import type React from 'react';
import {useCallback, useState} from 'react';

const THIS_IS_SOME_EXAMPLE_TEXT_IN_THE_TEXTAREA_DESCRIPTOR = msg({
	message: 'This is some example text in the text area.',
	comment: 'Description text in the index.',
});
const EDITABLE_TEXT_DESCRIPTOR = msg({
	message: 'Editable text',
	comment: 'Button or menu action label in the index. Keep it concise.',
});
const OPACITY_DESCRIPTOR = msg({
	message: 'Opacity',
	comment: 'Short label in the index. Keep it concise.',
});

const SHARE_DESCRIPTOR = msg({message: 'Share', comment: 'Menu action in the component gallery.'});
const DUPLICATE_DESCRIPTOR = msg({message: 'Duplicate', comment: 'Menu action in the component gallery.'});
const ARCHIVE_DESCRIPTOR = msg({message: 'Archive', comment: 'Menu action in the component gallery.'});
const EXTRA_OPTION_DESCRIPTOR = msg({
	message: 'Enable extra option',
	comment: 'Sample checkbox in the component gallery menu.',
});
const BETA_FEATURE_DESCRIPTOR = msg({
	message: 'Enable beta feature',
	comment: 'Sample checkbox in the component gallery menu.',
});

function useGalleryMenuState() {
	return useLocalObservable(() => ({
		extra: true,
		beta: false,
		mode: 'Mode A',
		opacity: 42,
		setExtra(checked: boolean) {
			this.extra = checked;
		},
		setBeta(checked: boolean) {
			this.beta = checked;
		},
		setMode(mode: string) {
			this.mode = mode;
		},
		setOpacity(value: number) {
			this.opacity = Math.round(value);
		},
	}));
}

interface GalleryMenuProps {
	state: ReturnType<typeof useGalleryMenuState>;
	onClose: () => void;
	sheetOpen?: boolean;
}

const GalleryMenu = observer(({state, onClose, sheetOpen}: GalleryMenuProps) => {
	const {i18n} = useLingui();
	const groups: Array<MenuGroupType> = [
		{
			items: [
				{
					label: i18n._(SETTINGS_DESCRIPTOR),
					icon: <GearIcon size={16} data-flx="user.component-gallery-tab.menu.settings" />,
					onClick: onClose,
				},
				{
					label: i18n._(SHARE_DESCRIPTOR),
					icon: <ShareFatIcon size={16} data-flx="user.component-gallery-tab.menu.share" />,
					onClick: onClose,
				},
				{
					label: i18n._(COPY_LINK_DESCRIPTOR),
					icon: <LinkSimpleIcon size={16} weight="bold" data-flx="user.component-gallery-tab.menu.copy" />,
					onClick: onClose,
				},
			],
		},
		{
			items: [
				{label: i18n._(EXTRA_OPTION_DESCRIPTOR), checked: state.extra, onChange: state.setExtra},
				{label: i18n._(BETA_FEATURE_DESCRIPTOR), checked: state.beta, onChange: state.setBeta},
			],
		},
		{
			items: ['Mode A', 'Mode B', 'Mode C'].map((label) => ({
				label,
				selected: state.mode === label,
				onSelect: () => state.setMode(label),
			})),
		},
		{
			items: [
				{
					label: i18n._(OPACITY_DESCRIPTOR),
					value: state.opacity,
					minValue: 0,
					maxValue: 100,
					onChange: state.setOpacity,
					onFormat: (value) => `${value}%`,
				},
			],
		},
		{
			items: [
				{
					label: i18n._(MORE_ACTIONS_DESCRIPTOR),
					items: [
						{label: i18n._(DUPLICATE_DESCRIPTOR), onClick: onClose},
						{label: i18n._(ARCHIVE_DESCRIPTOR), onClick: onClose},
					],
				},
				{
					label: i18n._(DELETE_DESCRIPTOR),
					icon: <TrashIcon size={16} data-flx="user.component-gallery-tab.menu.delete" />,
					danger: true,
					onClick: onClose,
				},
			],
		},
	];
	return sheetOpen === undefined ? (
		<DataMenuRenderer groups={groups} data-flx="user.component-gallery-tab.menu.desktop" />
	) : (
		<MenuBottomSheet
			isOpen={sheetOpen}
			onClose={onClose}
			title={i18n._(MORE_ACTIONS_DESCRIPTOR)}
			groups={groups}
			fitContent
			showCloseButton
			data-flx="user.component-gallery-tab.menu.sheet"
		/>
	);
});

interface GalleryAccordionSectionProps {
	id: string;
	title: React.ReactNode;
	description?: React.ReactNode;
	defaultExpanded?: boolean;
	children: React.ReactNode;
}

const GalleryAccordionSection: React.FC<GalleryAccordionSectionProps> = ({
	id,
	title,
	description,
	defaultExpanded = false,
	children,
}) => {
	return (
		<Accordion
			id={id}
			title={title}
			description={description}
			defaultExpanded={defaultExpanded}
			data-flx="user.component-gallery-tab.gallery-accordion-section.accordion"
		>
			{children}
		</Accordion>
	);
};
const ComponentGalleryTab: React.FC = observer(() => {
	const {i18n} = useLingui();
	const [primarySwitch, setPrimarySwitch] = useState(true);
	const [dangerSwitch, setDangerSwitch] = useState(false);
	const [selectValue, setSelectValue] = useState('opt1');
	const [selectValue2, setSelectValue2] = useState('size-md');
	const menu = useGalleryMenuState();
	const [sheetOpen, setSheetOpen] = useState(false);
	const [sliderValue2, setSliderValue2] = useState(75);
	const [sliderValue3, setSliderValue3] = useState(50);
	const [sliderValue4, setSliderValue4] = useState(75);
	const sliderValue5 = 60;
	const [color, setColor] = useState(PRIMARY_ACCENT);
	const [color2, setColor2] = useState(SECONDARY_ACCENT);
	const [checkboxChecked, setCheckboxChecked] = useState(false);
	const [checkboxChecked2, setCheckboxChecked2] = useState(true);
	const [radioGroupValue, setRadioGroupValue] = useState<string>('option1');
	const [inputValue1, setInputValue1] = useState('');
	const [inputValue2, setInputValue2] = useState('');
	const [inputValue3, setInputValue3] = useState('');
	const [searchValue, setSearchValue] = useState('');
	const [emailValue, setEmailValue] = useState('');
	const [passwordValue, setPasswordValue] = useState('');
	const [textareaValue1, setTextareaValue1] = useState('');
	const [textareaEdit, setTextareaValue2] = useState<string | null>(null);
	const textareaValue2 = textareaEdit ?? i18n._(THIS_IS_SOME_EXAMPLE_TEXT_IN_THE_TEXTAREA_DESCRIPTOR);
	const [textareaValue3, setTextareaValue3] = useState('');
	const [inlineEdit, setInlineEditValue] = useState<string | null>(null);
	const inlineEditValue = inlineEdit ?? i18n._(EDITABLE_TEXT_DESCRIPTOR);
	const radioOptions: Array<RadioOption<string>> = [
		{value: 'option1', name: <Trans>First option</Trans>, desc: <Trans>This is the first option description</Trans>},
		{value: 'option2', name: <Trans>Second option</Trans>, desc: <Trans>This is the second option description</Trans>},
		{value: 'option3', name: <Trans>Third option</Trans>, desc: <Trans>This is the third option description</Trans>},
	];
	const openContextMenu = useCallback(
		(event: React.MouseEvent<HTMLElement>) => {
			if (isMobileExperienceEnabled()) {
				event.preventDefault();
				setSheetOpen(true);
				return;
			}
			ContextMenuCommands.openFromEvent(event, ({onClose}) => (
				<GalleryMenu state={menu} onClose={onClose} data-flx="user.component-gallery-tab.context-menu" />
			));
		},
		[menu],
	);
	return (
		<SettingsTabContainer data-flx="user.component-gallery-tab.settings-tab-container">
			<SettingsTabContent data-flx="user.component-gallery-tab.settings-tab-content">
				<GalleryAccordionSection
					id="buttons"
					title={<Trans>Buttons</Trans>}
					defaultExpanded
					data-flx="user.component-gallery-tab.buttons"
				>
					<ButtonsTab openContextMenu={openContextMenu} data-flx="user.component-gallery-tab.buttons-tab" />
				</GalleryAccordionSection>
				<GalleryAccordionSection
					id="inputs"
					title={<Trans>Inputs & text</Trans>}
					data-flx="user.component-gallery-tab.inputs"
				>
					<InputsTab
						inputValue1={inputValue1}
						setInputValue1={setInputValue1}
						inputValue2={inputValue2}
						setInputValue2={setInputValue2}
						inputValue3={inputValue3}
						setInputValue3={setInputValue3}
						searchValue={searchValue}
						setSearchValue={setSearchValue}
						emailValue={emailValue}
						setEmailValue={setEmailValue}
						passwordValue={passwordValue}
						setPasswordValue={setPasswordValue}
						textareaValue1={textareaValue1}
						setTextareaValue1={setTextareaValue1}
						textareaValue2={textareaValue2}
						setTextareaValue2={setTextareaValue2}
						textareaValue3={textareaValue3}
						setTextareaValue3={setTextareaValue3}
						inlineEditValue={inlineEditValue}
						setInlineEditValue={setInlineEditValue}
						color={color}
						setColor={setColor}
						color2={color2}
						setColor2={setColor2}
						data-flx="user.component-gallery-tab.inputs-tab"
					/>
				</GalleryAccordionSection>
				<GalleryAccordionSection
					id="selections"
					title={<Trans>Selections</Trans>}
					data-flx="user.component-gallery-tab.selections"
				>
					<SelectionsTab
						selectValue={selectValue}
						setSelectValue={setSelectValue}
						selectValue2={selectValue2}
						setSelectValue2={setSelectValue2}
						primarySwitch={primarySwitch}
						setPrimarySwitch={setPrimarySwitch}
						dangerSwitch={dangerSwitch}
						setDangerSwitch={setDangerSwitch}
						checkboxChecked={checkboxChecked}
						setCheckboxChecked={setCheckboxChecked}
						checkboxChecked2={checkboxChecked2}
						setCheckboxChecked2={setCheckboxChecked2}
						radioGroupValue={radioGroupValue}
						setRadioGroupValue={setRadioGroupValue}
						radioOptions={radioOptions}
						sliderValue={menu.opacity}
						setSliderValue={menu.setOpacity}
						sliderValue2={sliderValue2}
						setSliderValue2={setSliderValue2}
						sliderValue3={sliderValue3}
						setSliderValue3={setSliderValue3}
						sliderValue4={sliderValue4}
						setSliderValue4={setSliderValue4}
						sliderValue5={sliderValue5}
						data-flx="user.component-gallery-tab.selections-tab"
					/>
				</GalleryAccordionSection>
				<GalleryAccordionSection
					id="overlays"
					title={<Trans>Overlays & menus</Trans>}
					data-flx="user.component-gallery-tab.overlays"
				>
					<OverlaysTab openContextMenu={openContextMenu} data-flx="user.component-gallery-tab.overlays-tab" />
				</GalleryAccordionSection>
				<GalleryAccordionSection
					id="indicators"
					title={<Trans>Indicators & status</Trans>}
					data-flx="user.component-gallery-tab.indicators"
				>
					<IndicatorsTab data-flx="user.component-gallery-tab.indicators-tab" />
				</GalleryAccordionSection>
				<GalleryAccordionSection
					id="status"
					title={<Trans>Status slate</Trans>}
					description={<Trans>A reusable component for empty states, errors, and status messages.</Trans>}
					data-flx="user.component-gallery-tab.status"
				>
					<StatusSlate
						Icon={WarningCircleIcon}
						title="Lorem ipsum dolor sit amet"
						description="Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."
						actions={[
							{
								text: <Trans>Primary action</Trans>,
								onClick: () => {},
							},
							{
								text: <Trans>Secondary action</Trans>,
								onClick: () => {},
								variant: 'secondary',
							},
						]}
						data-flx="user.component-gallery-tab.status-slate"
					/>
				</GalleryAccordionSection>
				<GalleryAccordionSection
					id="markdown"
					title={<Trans>Markdown</Trans>}
					data-flx="user.component-gallery-tab.markdown"
				>
					<MarkdownTab data-flx="user.component-gallery-tab.markdown-tab" />
				</GalleryAccordionSection>
			</SettingsTabContent>
			{isMobileExperienceEnabled() && (
				<GalleryMenu
					state={menu}
					onClose={() => setSheetOpen(false)}
					sheetOpen={sheetOpen}
					data-flx="user.component-gallery-tab.mobile-menu"
				/>
			)}
		</SettingsTabContainer>
	);
});

export default ComponentGalleryTab;
