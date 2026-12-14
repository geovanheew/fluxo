// SPDX-License-Identifier: AGPL-3.0-or-later

import {SearchFilterChip} from '@app/features/search/components/search/SearchFilterChip';
import {Checkbox} from '@app/features/ui/checkbox/Checkbox';
import {Slider} from '@app/features/ui/components/Slider';
import {SegmentedTabs} from '@app/features/ui/segmented_tabs/SegmentedTabs';
import ComponentGalleryTab from '@app/features/user/components/modals/tabs/component_gallery_tab';
import {DirectionProvider} from '@base-ui/react/direction-provider';
import {useState} from 'react';
import {createPortal} from 'react-dom';

// Only the temporary browser-test build maps the unauthenticated route to this page.
export default function Gallery() {
	const [filter, setFilter] = useState(true);
	const [tab, setTab] = useState('all');
	const [mixed, setMixed] = useState(true);
	const direction = location.search.includes('rtl') ? 'rtl' : 'ltr';
	return createPortal(
		<DirectionProvider direction={direction}>
			<main
				dir={direction}
				style={{position: 'fixed', inset: 0, overflow: 'auto', background: 'var(--background-primary)', zIndex: 1}}
			>
				<div style={{maxWidth: 650, margin: 'auto', padding: 12}}>
					<ComponentGalleryTab />
					<SearchFilterChip
						label="From"
						value="Alex"
						isActive={filter}
						onPress={() => setFilter(true)}
						onRemove={() => setFilter(false)}
					/>
					<Checkbox indeterminate={mixed} checked={!mixed} onChange={(checked) => setMixed(!checked)}>
						Previews
					</Checkbox>
					<SegmentedTabs
						ariaLabel="Messages"
						selectedTab={tab}
						onTabChange={setTab}
						tabs={[
							{id: 'all', label: 'All'},
							{id: 'unread', label: 'Unread'},
							{id: 'saved', label: 'Saved'},
						]}
					/>
					<Slider
						ariaLabel="Uneven scale"
						defaultValue={20}
						factoryDefaultValue={20}
						markers={[0, 20, 50, 100]}
						equidistant
						step={1}
						mini
					/>
					<Slider ariaLabel="Media volume" defaultValue={30} factoryDefaultValue={50} orientation="vertical" mini />
				</div>
			</main>
		</DirectionProvider>,
		document.body,
	);
}
