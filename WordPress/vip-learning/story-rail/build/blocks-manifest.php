<?php
// This file is generated. Do not modify it manually.
return array(
	'story-rail' => array(
		'$schema' => 'https://schemas.wp.org/trunk/block.json',
		'apiVersion' => 3,
		'name' => 'learning/story-rail',
		'version' => '0.1.0',
		'title' => 'Story Rail',
		'category' => 'widgets',
		'icon' => 'list-view',
		'description' => 'Display a newsroom rail of stories from one category, with up to two pinned stories.',
		'example' => array(
			
		),
		'attributes' => array(
			'categoryId' => array(
				'type' => 'number',
				'default' => 0
			),
			'numberOfStories' => array(
				'type' => 'number',
				'default' => 5
			),
			'showPublishDate' => array(
				'type' => 'boolean',
				'default' => false
			),
			'pinnedStoryIds' => array(
				'type' => 'array',
				'default' => array(
					
				),
				'items' => array(
					'type' => 'number'
				)
			)
		),
		'supports' => array(
			'html' => false,
			'align' => array(
				'wide',
				'full'
			),
			'spacing' => array(
				'margin' => true,
				'padding' => true
			)
		),
		'textdomain' => 'story-rail',
		'editorScript' => 'file:./index.js',
		'editorStyle' => 'file:./index.css',
		'style' => 'file:./style-index.css',
		'render' => 'file:./render.php'
	)
);
