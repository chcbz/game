<?php
/**
 * Plugin Name: Hugh Games – Click to Play
 * Plugin URI: https://game.chcbz.net/embed-games/
 * Description: Add a reaction test, click counter or 10-second game with [hugh_game]. External games load only on request.
 * Version: 1.0.0
 * Requires at least: 6.0
 * Requires PHP: 7.4
 * Author: Hugh Games
 * Update URI: https://github.com/chcbz/game/releases/tag/wordpress-v1
 * License: GPL-2.0-or-later
 */

defined( 'ABSPATH' ) || exit;

function hugh_games_shortcode( $attributes = array() ) {
    $args = shortcode_atts(
        array(
            'game'    => 'ten',
            'lang'    => 'en',
            'width'   => '520',
            'seconds' => '5',
        ),
        $attributes
    );
    $games = array(
        'ten'      => array( '10 second challenge', '10 秒挑战', '10-second-challenge' ),
        'reaction' => array( 'Reaction time test', '反应速度测试', 'reaction-time-test' ),
        'cps'      => array( 'Click speed test', '手速测试', 'cps-test' ),
    );
    // Only predefined options may affect the URL and markup.
    $kind    = in_array( $args['game'], array_keys( $games ), true ) ? $args['game'] : 'ten';
    $zh      = 'zh' === $args['lang'];
    $seconds = 'cps' === $kind && in_array( $args['seconds'], array( '1', '10', '30', '60' ), true ) ? '/' . $args['seconds'] : '';
    $width   = '320' === $args['width'] ? 320 : 520;
    $title   = $games[ $kind ][ $zh ? 1 : 0 ] . ' · Hugh Games';
    $origin  = 'https://game.chcbz.net/';
    $src     = $origin . $kind . '-widget.html#' . ( $zh ? 'zh' : 'en' ) . $seconds;
    $url     = $origin . ( $zh ? 'zh/' : '' ) . $games[ $kind ][2] . '/#widget';

    wp_enqueue_script( 'hugh-games-loader', plugins_url( 'play.js', __FILE__ ), array(), '1.0.0', true );
    return sprintf(
        '<div class="hugh-game" lang="%1$s"><button type="button" hidden data-hugh-src="%2$s" data-hugh-width="%3$d" data-hugh-title="%4$s">%5$s</button> <small>%6$s</small> <a href="%7$s" rel="noopener noreferrer nofollow" target="_blank">%8$s ↗</a></div>',
        $zh ? 'zh-CN' : 'en',
        esc_url( $src ),
        $width,
        esc_attr( $title ),
        esc_html( ( $zh ? '试玩：' : 'Play: ' ) . $games[ $kind ][ $zh ? 1 : 0 ] ),
        esc_html( $zh ? '点击后从 game.chcbz.net 加载。' : 'Loads from game.chcbz.net on click.' ),
        esc_url( $url ),
        esc_html( $title )
    );
}
add_shortcode( 'hugh_game', 'hugh_games_shortcode' );
