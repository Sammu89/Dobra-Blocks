<?php
/**
 * Usage statistics for the author of the plugin
 *
 * Only after an administrator ticks the box that allows it, in Settings > Dobra Blocks.
 *
 * @package DobraBlocks
 * @since 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Sends how the plugin is used, and its errors, to its author
 *
 * Whatever get_report() returns must match the text of render_consent(), "External services" in
 * readme.txt and docs/statistics-privacy.md.
 */
class Dobra_Blocks_Usage_Statistics {

	/**
	 * Address that receives the reports. While it is empty, nothing is sent.
	 *
	 * It ends in a slash, because the server redirects the address of a folder without it.
	 */
	const ENDPOINT = 'https://sammu.freeboxos.fr/plugins/receiver/';

	/**
	 * Name of this plugin in the reports. The same server receives those of other plugins.
	 */
	const PLUGIN = 'dobra-blocks';

	/**
	 * Privacy policy of the reports.
	 */
	const POLICY_URL = 'https://github.com/Sammu89/dobra-blocks/blob/main/docs/statistics-privacy.md';

	/**
	 * Consent: when it was given and the key that proves that later requests come from this site.
	 *
	 * Not one of the settings of the plugin, so nothing that writes those can give consent.
	 */
	const OPTION_NAME = 'dobra_blocks_usage_statistics';

	/**
	 * Errors that wait for the next report.
	 */
	const ERRORS_OPTION = 'dobra_blocks_plugin_errors';

	/**
	 * Different errors kept until the next report.
	 */
	const MAX_ERRORS = 20;

	/**
	 * Field of the checkbox.
	 */
	const FIELD = 'dobra_blocks_share_usage_statistics';

	/**
	 * Weekly report.
	 */
	const SEND_HOOK = 'dobra_blocks_send_usage_statistics';

	/**
	 * Request to erase the reports of this site.
	 */
	const ERASE_HOOK = 'dobra_blocks_erase_usage_statistics';

	/**
	 * Days on which a failed request to erase is tried.
	 */
	const ERASE_ATTEMPTS = 7;

	/**
	 * Scripts of the dashboard, and the kinds of error they can have. The same kinds as in
	 * shared/utils/report-errors.js.
	 */
	const SCRIPTS      = array( 'build/editor/index.js', 'build/themes/index.js' );
	const SCRIPT_TYPES = array( 'Error', 'TypeError', 'ReferenceError', 'RangeError', 'SyntaxError', 'URIError', 'InternalError' );

	/**
	 * Add the hooks
	 *
	 * @return void
	 */
	public static function init() {
		add_action( self::SEND_HOOK, array( __CLASS__, 'send_report' ) );
		add_action( self::ERASE_HOOK, array( __CLASS__, 'send_erase_request' ), 10, 3 );
		add_action( 'admin_action_update', array( __CLASS__, 'save_consent' ) );
		add_action( 'rest_api_init', array( __CLASS__, 'register_route' ) );
		register_shutdown_function(
			function () {
				self::record_error( error_get_last() );
			}
		);
	}

	/**
	 * Get the address that receives the reports
	 *
	 * @return string Empty when there is none.
	 */
	public static function get_endpoint() {
		/**
		 * Filters the address that receives the usage statistics.
		 *
		 * @since 1.0.0
		 * @param string $endpoint Address.
		 */
		return (string) apply_filters( 'dobra_blocks_usage_statistics_endpoint', self::ENDPOINT );
	}

	/**
	 * Whether an administrator allowed the reports
	 *
	 * @return bool
	 */
	public static function is_allowed() {
		return (bool) get_option( self::OPTION_NAME );
	}

	/**
	 * Save the box when the settings screen is saved
	 *
	 * The box is not a registered setting: the answer has its own option, with a key.
	 *
	 * @return void
	 */
	public static function save_consent() {
		if ( ! defined( 'DOBRA_BLOCKS_SETTINGS_PAGE' ) || ! isset( $_POST['option_page'] ) || DOBRA_BLOCKS_SETTINGS_PAGE !== $_POST['option_page'] ) {
			return;
		}
		check_admin_referer( DOBRA_BLOCKS_SETTINGS_PAGE . '-options' );
		if ( current_user_can( 'manage_options' ) ) {
			self::set_allowed( ! empty( $_POST[ self::FIELD ] ) );
		}
	}

	/**
	 * Save the answer of an administrator
	 *
	 * @param bool $allowed Whether the reports are allowed.
	 * @return void
	 */
	public static function set_allowed( $allowed ) {
		if ( self::is_allowed() === $allowed ) {
			return;
		}

		if ( $allowed ) {
			update_option(
				self::OPTION_NAME,
				array(
					'allowed_at' => gmdate( 'c' ),
					'key'        => wp_generate_password( 40, false ),
				),
				false
			);
			self::schedule_cron();
			return;
		}

		$consent = get_option( self::OPTION_NAME );
		delete_option( self::OPTION_NAME );
		delete_option( self::ERRORS_OPTION );
		self::unschedule_cron();
		wp_schedule_single_event( time(), self::ERASE_HOOK, array( home_url( '/' ), $consent['key'], 1 ) );
	}

	/**
	 * Schedule the weekly report, if it is allowed
	 *
	 * @return void
	 */
	public static function schedule_cron() {
		if ( self::is_allowed() && ! wp_next_scheduled( self::SEND_HOOK ) ) {
			wp_schedule_event( time() + HOUR_IN_SECONDS, 'weekly', self::SEND_HOOK );
		}
	}

	/**
	 * Stop the weekly report
	 *
	 * @return void
	 */
	public static function unschedule_cron() {
		wp_clear_scheduled_hook( self::SEND_HOOK );
	}

	/**
	 * Keep a fatal error of the plugin for a report within the hour
	 *
	 * The message stays out, because it can have data about a person.
	 *
	 * @param array|null $error Error, as error_get_last() returns it.
	 * @return void
	 */
	public static function record_error( $error ) {
		$types = array(
			E_ERROR             => 'E_ERROR',
			E_PARSE             => 'E_PARSE',
			E_COMPILE_ERROR     => 'E_COMPILE_ERROR',
			E_USER_ERROR        => 'E_USER_ERROR',
			E_RECOVERABLE_ERROR => 'E_RECOVERABLE_ERROR',
		);
		if ( ! $error || ! isset( $types[ $error['type'] ] ) || ! self::is_allowed() ) {
			return;
		}

		$plugin_dir = wp_normalize_path( DOBRA_BLOCKS_PLUGIN_DIR );
		$file       = wp_normalize_path( $error['file'] );
		if ( strpos( $file, $plugin_dir ) !== 0 ) {
			return;
		}

		$type = $types[ $error['type'] ];
		if ( preg_match( '/^Uncaught ([\w\\\\]+)/', $error['message'], $match ) ) {
			$type = $match[1];
		} elseif ( strpos( $error['message'], 'Allowed memory size' ) === 0 ) {
			$type = 'Out of memory';
		} elseif ( strpos( $error['message'], 'Maximum execution time' ) === 0 ) {
			$type = 'Timeout';
		}
		self::keep_error( $type, substr( $file, strlen( $plugin_dir ) ), (int) $error['line'] );
	}

	/**
	 * Add an error to the ones that wait, or count it again
	 *
	 * @param string $type Kind of error.
	 * @param string $file File, from the folder of the plugin.
	 * @param int    $line Line.
	 * @return void
	 */
	private static function keep_error( $type, $file, $line ) {
		$entry  = array(
			'version' => DOBRA_BLOCKS_VERSION,
			'type'    => $type,
			'file'    => $file,
			'line'    => $line,
		);
		$id     = implode( '|', $entry );
		$errors = get_option( self::ERRORS_OPTION, array() );
		if ( ! $errors ) {
			wp_schedule_single_event( time() + HOUR_IN_SECONDS, self::SEND_HOOK );
		}
		if ( isset( $errors[ $id ] ) ) {
			++$errors[ $id ]['count'];
		} elseif ( count( $errors ) < self::MAX_ERRORS ) {
			$errors[ $id ] = $entry + array( 'count' => 1 );
		}
		update_option( self::ERRORS_OPTION, $errors, false );
	}

	/**
	 * Route where the dashboard leaves the errors of its scripts
	 *
	 * @return void
	 */
	public static function register_route() {
		register_rest_route(
			'dobra-blocks/v1',
			'/errors',
			array(
				'methods'             => 'POST',
				'callback'            => array( __CLASS__, 'record_script_error' ),
				'permission_callback' => function () {
					return current_user_can( 'edit_posts' );
				},
				'args'                => array(
					'version' => array(
						'type'     => 'string',
						'required' => true,
					),
					'type'    => array(
						'type'     => 'string',
						'enum'     => self::SCRIPT_TYPES,
						'required' => true,
					),
					'file'    => array(
						'type'     => 'string',
						'enum'     => self::SCRIPTS,
						'required' => true,
					),
					'line'    => array(
						'type'     => 'integer',
						'minimum'  => 1,
						'maximum'  => 100000,
						'required' => true,
					),
				),
			)
		);
	}

	/**
	 * Keep an error of a script of the dashboard
	 *
	 * @param WP_REST_Request $request Request.
	 * @return WP_REST_Response
	 */
	public static function record_script_error( $request ) {
		// A tab left open during an update still has the older script.
		if ( self::is_allowed() && DOBRA_BLOCKS_VERSION === $request['version'] ) {
			self::keep_error( $request['type'], $request['file'], $request['line'] );
		}
		return new WP_REST_Response( null, 204 );
	}

	/**
	 * Send the report
	 *
	 * A report that fails is not repeated, because the next one has newer totals and the errors
	 * that wait.
	 *
	 * @return void
	 */
	public static function send_report() {
		// The second is missing when WordPress is too old for the plugin.
		if ( ! self::is_allowed() || ! function_exists( 'dobra_blocks_count_usage' ) ) {
			return;
		}
		$consent = get_option( self::OPTION_NAME );
		$report  = array(
			'action' => 'report',
			'plugin' => self::PLUGIN,
			'key'    => $consent['key'],
		) + self::get_report();
		if ( self::post( $report ) ) {
			delete_option( self::ERRORS_OPTION );
		}
	}

	/**
	 * Ask for the reports of this site to be erased
	 *
	 * @param string $site    Address of the site in the reports.
	 * @param string $key     Key of the consent that ended.
	 * @param int    $attempt Attempt number, from 1.
	 * @return void
	 */
	public static function send_erase_request( $site, $key, $attempt ) {
		$sent = self::post(
			array(
				'action' => 'erase',
				'plugin' => self::PLUGIN,
				'key'    => $key,
				'site'   => $site,
			)
		);

		if ( ! $sent && $attempt < self::ERASE_ATTEMPTS ) {
			wp_schedule_single_event( time() + DAY_IN_SECONDS, self::ERASE_HOOK, array( $site, $key, $attempt + 1 ) );
		}
	}

	/**
	 * Get the content of a report
	 *
	 * Only totals of public content, names of functions and errors without their message.
	 * Nothing about a person.
	 *
	 * @return array
	 */
	public static function get_report() {
		$usage = dobra_blocks_count_usage();
		return array(
			'site'     => home_url( '/' ),
			'versions' => array(
				'plugin'    => DOBRA_BLOCKS_VERSION,
				'wordpress' => get_bloginfo( 'version' ),
				'php'       => PHP_VERSION,
			),
			'features' => $usage['features'],
			'errors'   => array_values( get_option( self::ERRORS_OPTION, array() ) ),
			'totals'   => $usage['totals'],
		);
	}

	/**
	 * Render the checkbox and the explanation
	 *
	 * @param bool $checked Whether the box is ticked.
	 * @return void
	 */
	public static function render_consent( $checked ) {
		?>
		<p><label><input type="checkbox" name="<?php echo esc_attr( self::FIELD ); ?>" value="1" <?php checked( $checked ); ?>> <?php esc_html_e( 'Send statistics about how the plugin works', 'dobra-blocks' ); ?></label></p>
		<p class="description"><?php esc_html_e( 'They show the author of the plugin how it is used and whether it has problems, and help to improve it.', 'dobra-blocks' ); ?></p>
		<p class="description"><?php esc_html_e( 'Sends the address of the site; the versions of the plugin, WordPress and PHP; how many published pages have accordions, tabs and tables of contents; how many themes were created; which functions and ready-made themes are in use; and the errors of the plugin (type, file, line, version and how many times).', 'dobra-blocks' ); ?></p>
		<p class="description">
			<?php esc_html_e( 'Does not send content, nor names, emails, passwords or activity of the people who use the site.', 'dobra-blocks' ); ?>
			<a href="<?php echo esc_url( self::POLICY_URL ); ?>" target="_blank" rel="noopener noreferrer"><?php esc_html_e( 'Privacy policy', 'dobra-blocks' ); ?></a>
		</p>
		<?php
	}

	/**
	 * Send data to the author of the plugin
	 *
	 * @param array $data Data.
	 * @return bool Whether the server accepted it.
	 */
	private static function post( $data ) {
		$endpoint = self::get_endpoint();
		if ( '' === $endpoint ) {
			return false;
		}

		$response = wp_remote_post(
			$endpoint,
			array(
				'timeout' => 10,
				'headers' => array( 'Content-Type' => 'application/json' ),
				'body'    => wp_json_encode( $data ),
			)
		);

		return wp_remote_retrieve_response_code( $response ) === 200;
	}
}
