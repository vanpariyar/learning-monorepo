import type { ReactNode } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { BlockEditProps } from '@wordpress/blocks';
import type { Post } from '@wordpress/core-data';
import Edit, { type EditorsChoiceAttributes } from '../../src/editors-choice/edit';

const { mockUseEntityRecords } = vi.hoisted( () => ( {
	mockUseEntityRecords: vi.fn(),
} ) );

vi.mock( '@wordpress/block-editor', () => ( {
	InspectorControls: ( { children }: { children: ReactNode } ) => (
		<div data-testid="inspector-controls">{ children }</div>
	),
	useBlockProps: () => ( { className: 'wp-block-learning-editors-choice' } ),
} ) );

vi.mock( '@wordpress/components', () => ( {
	PanelBody: ( {
		title,
		children,
	}: {
		title?: string;
		children: ReactNode;
	} ) => <section aria-label={ title }>{ children }</section>,
	Spinner: () => <div role="status" aria-label="Loading posts" />,
	CheckboxControl: ( {
		label,
		checked,
		disabled,
		onChange,
	}: {
		label: string;
		checked: boolean;
		disabled?: boolean;
		onChange: ( checked: boolean ) => void;
	} ) => (
		<label>
			<input
				type="checkbox"
				checked={ checked }
				disabled={ disabled }
				onChange={ ( event ) => onChange( event.target.checked ) }
			/>
			{ label }
		</label>
	),
} ) );

vi.mock( '@wordpress/core-data', () => ( {
	useEntityRecords: mockUseEntityRecords,
} ) );

function makePost( id: number, renderedTitle: string ): Post {
	return {
		id,
		title: { rendered: renderedTitle },
	} as Post;
}

function renderEdit(
	selectedPosts: number[] = [],
	setAttributes = vi.fn()
) {
	const props = {
		attributes: { selectedPosts },
		setAttributes,
	} as unknown as BlockEditProps< EditorsChoiceAttributes >;

	return {
		setAttributes,
		...render( <Edit { ...props } /> ),
	};
}

describe( 'Edit component', () => {
	beforeEach( () => {
		mockUseEntityRecords.mockReset();
	} );

	it( 'queries latest published posts and displays a spinner while resolving', () => {
		mockUseEntityRecords.mockReturnValue( {
			records: undefined,
			isResolving: true,
		} );

		renderEdit();

		expect( mockUseEntityRecords ).toHaveBeenCalledWith(
			'postType',
			'post',
			{
				per_page: 10,
				orderby: 'date',
				order: 'desc',
				status: 'publish',
			}
		);
		expect(
			screen.getByRole( 'status', { name: 'Loading posts' } )
		).toBeInTheDocument();
		expect(
			screen.getByText( 'Select up to 3 posts (0/3 selected).' )
		).toBeInTheDocument();
		expect( screen.queryByRole( 'list' ) ).not.toBeInTheDocument();
	} );

	it( 'displays empty-state message when no recent posts are returned', () => {
		mockUseEntityRecords.mockReturnValue( {
			records: [],
			isResolving: false,
		} );

		renderEdit();

		expect(
			screen.getByText( 'No recent posts found.' )
		).toBeInTheDocument();
		expect( screen.queryByRole( 'checkbox' ) ).not.toBeInTheDocument();
	} );

	it( 'renders decoded post titles, untitled fallback, and fallback Post #ID in canvas', () => {
		mockUseEntityRecords.mockReturnValue( {
			records: [
				makePost( 10, 'First &amp; Best' ),
				makePost( 20, '' ),
			],
			isResolving: false,
		} );

		renderEdit( [ 10, 99 ] );

		expect(
			screen.getByRole( 'checkbox', { name: 'First & Best' } )
		).toBeChecked();
		expect(
			screen.getByRole( 'checkbox', { name: '(no title)' } )
		).not.toBeChecked();

		const list = screen.getByRole( 'list' );
		const items = within( list ).getAllByRole( 'listitem' );
		expect( items ).toHaveLength( 2 );
		expect( items[ 0 ] ).toHaveTextContent( 'First & Best' );
		expect( items[ 1 ] ).toHaveTextContent( 'Post #99' );
	} );

	it( 'adds a post ID when checking an unselected post and removes one when unchecking', async () => {
		const user = userEvent.setup();
		mockUseEntityRecords.mockReturnValue( {
			records: [
				makePost( 1, 'Post One' ),
				makePost( 2, 'Post Two' ),
				makePost( 3, 'Post Three' ),
			],
			isResolving: false,
		} );

		const setAttributes = vi.fn();
		renderEdit( [ 1, 3 ], setAttributes );

		await user.click( screen.getByRole( 'checkbox', { name: 'Post Two' } ) );
		expect( setAttributes ).toHaveBeenNthCalledWith( 1, {
			selectedPosts: [ 1, 3, 2 ],
		} );

		await user.click( screen.getByRole( 'checkbox', { name: 'Post One' } ) );
		expect( setAttributes ).toHaveBeenNthCalledWith( 2, {
			selectedPosts: [ 3 ],
		} );
	} );

	it( 'normalizes invalid IDs, caps selection at 3, and disables additional checkboxes', async () => {
		const user = userEvent.setup();
		mockUseEntityRecords.mockReturnValue( {
			records: [
				makePost( 1, 'Post One' ),
				makePost( 2, 'Post Two' ),
				makePost( 3, 'Post Three' ),
				makePost( 4, 'Post Four' ),
			],
			isResolving: false,
		} );

		const setAttributes = vi.fn();
		renderEdit( [ 0, -5, 1, 1, 2, 3, 4 ], setAttributes );

		expect(
			screen.getByText( 'Select up to 3 posts (3/3 selected).' )
		).toBeInTheDocument();
		expect(
			screen.getByRole( 'checkbox', { name: 'Post One' } )
		).toBeEnabled();
		expect(
			screen.getByRole( 'checkbox', { name: 'Post Two' } )
		).toBeEnabled();
		expect(
			screen.getByRole( 'checkbox', { name: 'Post Three' } )
		).toBeEnabled();

		const fourthCheckbox = screen.getByRole( 'checkbox', {
			name: 'Post Four',
		} );
		expect( fourthCheckbox ).toBeDisabled();

		await user.click( fourthCheckbox );
		expect( setAttributes ).not.toHaveBeenCalled();
	} );
} );
