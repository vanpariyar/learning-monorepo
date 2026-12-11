<?php
/**
 * Unit tests for plugin hook registration in editors-choice.php.
 *
 * @package Learning
 */

namespace EditorsChoice\Tests;

use Brain\Monkey\Actions;
use PHPUnit\Framework\Attributes\PreserveGlobalState;
use PHPUnit\Framework\Attributes\RunInSeparateProcess;

class EditorsChoiceRegistrationTest extends TestCase {
	#[RunInSeparateProcess]
	#[PreserveGlobalState( false )]
	public function test_plugin_load_registers_expected_action_hooks(): void {
		Actions\expectAdded( 'init' )
			->once()
			->with( 'learning_editors_choice_block_init' );

		Actions\expectAdded( 'rest_api_init' )
			->once()
			->with( 'learning_editors_choice_register_rest_field' );

		require dirname( __DIR__, 2 ) . '/editors-choice.php';
	}
}
