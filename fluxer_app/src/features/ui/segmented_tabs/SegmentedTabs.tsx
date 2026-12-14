// SPDX-License-Identifier: AGPL-3.0-or-later

import FocusRing from '@app/features/ui/focus_ring/FocusRing';
import styles from '@app/features/ui/segmented_tabs/SegmentedTabs.module.css';
import {
	getHorizontalTabNavigationDirection,
	getNextTabIndex,
	getTabNavigationDirection,
} from '@app/features/ui/tabs/TabKeyboardNavigation';
import {clsx} from 'clsx';
import type React from 'react';
import {useRef} from 'react';

export interface SegmentedTab<T extends string = string> {
	id: T;
	label: string;
	icon?: React.ReactNode;
}

interface SegmentedTabsProps<T extends string = string> {
	tabs: Array<SegmentedTab<T>>;
	selectedTab: T;
	onTabChange: (tab: T) => void;
	ariaLabel?: string;
	className?: string;
	semantics?: 'tabs' | 'radio';
}

export function SegmentedTabs<T extends string = string>({
	tabs,
	selectedTab,
	onTabChange,
	ariaLabel,
	className,
	semantics = 'tabs',
}: SegmentedTabsProps<T>) {
	const radio = semantics === 'radio';
	const tabRefs = useRef(new Map<T, HTMLButtonElement>());
	const selectedIndex = tabs.findIndex((tab) => tab.id === selectedTab);
	const focusTab = (tabId: T) => {
		tabRefs.current.get(tabId)?.focus();
	};
	const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, tabId: T) => {
		const currentIndex = tabs.findIndex((tab) => tab.id === tabId);
		if (currentIndex < 0) return;
		const direction =
			radio && (event.key === 'ArrowUp' || event.key === 'ArrowDown')
				? getTabNavigationDirection(event.key, 'vertical')
				: getHorizontalTabNavigationDirection(event.key, event.currentTarget);
		if (!direction) return;
		const nextIndex = getNextTabIndex(currentIndex, tabs.length, direction);
		if (nextIndex == null) return;
		event.preventDefault();
		event.stopPropagation();
		const nextTab = tabs[nextIndex];
		if (!nextTab) return;
		onTabChange(nextTab.id);
		focusTab(nextTab.id);
	};
	return (
		<div className={clsx(styles.container, className)} data-flx="ui.segmented-tabs.segmented-tabs.container">
			<div
				className={styles.tabList}
				{...(radio
					? {role: 'radiogroup', 'aria-label': ariaLabel}
					: {role: 'tablist', 'aria-label': ariaLabel, 'aria-orientation': 'horizontal' as const})}
				data-flx="ui.segmented-tabs.segmented-tabs.tab-list"
			>
				{tabs.map((tab, index) => {
					const isSelected = selectedTab === tab.id;
					return (
						<FocusRing key={tab.id} offset={-2} data-flx="ui.segmented-tabs.segmented-tabs.focus-ring">
							<button
								ref={(element) => {
									if (element) {
										tabRefs.current.set(tab.id, element);
									} else {
										tabRefs.current.delete(tab.id);
									}
								}}
								type="button"
								{...(radio ? {role: 'radio', 'aria-checked': isSelected} : {role: 'tab', 'aria-selected': isSelected})}
								tabIndex={isSelected || (selectedIndex < 0 && index === 0) ? 0 : -1}
								onClick={() => onTabChange(tab.id)}
								onKeyDown={(event) => handleKeyDown(event, tab.id)}
								className={clsx(styles.tab, isSelected ? styles.tabActive : styles.tabInactive)}
								data-flx="ui.segmented-tabs.segmented-tabs.tab.button"
							>
								{tab.icon ? (
									<span className={styles.tabContent} data-flx="ui.segmented-tabs.segmented-tabs.tab.content">
										{tab.icon}
										<span className={styles.tabLabel} data-flx="ui.segmented-tabs.segmented-tabs.tab.label">
											{tab.label}
										</span>
									</span>
								) : (
									tab.label
								)}
							</button>
						</FocusRing>
					);
				})}
			</div>
		</div>
	);
}
