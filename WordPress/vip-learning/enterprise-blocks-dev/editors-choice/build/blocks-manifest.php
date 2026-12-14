<?php
// This file is generated. Do not modify it manually.
return array(
	'editors-choice' => array(
		'$schema' => 'https://schemas.wp.org/trunk/block.json',
		'apiVersion' => 3,
		'name' => 'learning/editors-choice',
		'version' => '0.1.0',
		'title' => 'Editors Choice',
		'category' => 'widgets',
		'icon' => 'media-interactive',
		'description' => 'This Blocks let editors choice their own post to display in frontend.',
		'example' => array(
			
		),
		'attributes' => array(
			'selectedPosts' => array(
				'type' => 'array',
				'default' => array(
					
				),
				'items' => array(
					'type' => 'integer'
				)
			)
		),
		'supports' => array(
			'html' => false
		),
		'textdomain' => 'editors-choice',
		'editorScript' => 'file:./index.js',
		'editorStyle' => 'file:./index.css',
		'style' => 'file:./style-index.css',
		'render' => 'file:./render.php'
	)
);
