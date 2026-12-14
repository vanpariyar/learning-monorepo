<?php
/**
 * Unit tests for plugin hook registration in editors-choice.php.
 *
 * @package Learning
 */

namespace EditorsChoice\Tests;

use Brain\Monkey\Actions;
use EditorsChoice\BlockRegistrar;
use EditorsChoice\Plugin;
use EditorsChoice\RestField;
use PHPUnit\Framework\Attributes\PreserveGlobalState;
use PHPUnit\Framework\Attributes\RunInSeparateProcess;

class EditorsChoiceRegistrationTest extends TestCase {
	#[RunInSeparateProcess]
	#[PreserveGlobalState( false )]
	public function test_plugin_load_registers_expected_action_hooks(): void {
		Actions\expectAdded( 'init' )
			->once()
			->with(
				\Mockery::on(
					static function ( $callback ): bool {
						return is_array( $callback )
							&& ( $callback[0] ?? null ) instanceof BlockRegistrar
							&& 'register_blocks' === ( $callback[1] ?? null );
					}
				)
			);

		Actions\expectAdded( 'rest_api_init' )
			->once()
			->with(
				\Mockery::on(
					static function ( $callback ): bool {
						return is_array( $callback )
							&& ( $callback[0] ?? null ) instanceof RestField
							&& 'register_field' === ( $callback[1] ?? null );
					}
				)
			);

		require dirname( __DIR__, 2 ) . '/editors-choice.php';

		$plugin = Plugin::get_instance();
		$this->assertSame( $plugin, Plugin::get_instance() );

		// Second init() call should be a no-op and not re-register hooks.
		$plugin->init();
	}
}
