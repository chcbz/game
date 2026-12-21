<?php
// Test fixture for an isolated Playground installation only. Not packaged.
defined( 'ABSPATH' ) || exit;
if ( ! shortcode_exists( 'hugh_game' ) || wp_script_is( 'hugh-games-loader' ) ) {
    throw new Exception( 'Unexpected initial plugin state' );
}
$codes = json_decode( file_get_contents( '/out/codes.json' ), true );
$content = '';
foreach ( $codes as $shortcode ) {
    $content .= "<!-- wp:shortcode -->\n" . $shortcode . "\n<!-- /wp:shortcode -->\n\n";
}
$id = wp_insert_post( array(
    'post_title' => 'Local widget test',
    'post_status' => 'publish',
    'post_content' => $content,
) );
$post = get_post( $id );
$rendered = apply_filters( 'the_content', $post->post_content );
if ( ! wp_script_is( 'hugh-games-loader' ) ) {
    throw new Exception( 'Script was not enqueued' );
}
file_put_contents( '/out/content.html', $rendered );
file_put_contents( '/out/play.js', file_get_contents( WP_PLUGIN_DIR . '/hugh-games/play.js' ) );
file_put_contents( '/out/version.txt', get_bloginfo( 'version' ) . ' / PHP ' . PHP_VERSION );
