<?php

declare(strict_types=1);

namespace Controllers;

use Models\ResourceModel;
use Core\Response;
use PDOException;

class ResourceController
{
    public function __construct(
        private ResourceModel $resources
    ) {
    }

    /**
     * GET /api/resources
     *
     * Retrieve published resources with optional filters.
     */
    public function index(): void
    {
        try {
            if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
                header('Allow: GET');

                Response::json(405, [
                    'success' => false,
                    'message' => 'Method not allowed.'
                ]);
            }

            // Read query parameters.
            $type = isset($_GET['type'])
                ? trim((string) $_GET['type'])
                : null;

            $language = isset($_GET['language'])
                ? trim((string) $_GET['language'])
                : null;

            $search = isset($_GET['search'])
                ? trim((string) $_GET['search'])
                : null;

            // Convert homepage type values to database ENUM values.
            if ($type === 'youtube') {
                $type = 'youtube_channel';
            }

            // Validate resource type.
            $allowedTypes = [
                'youtube_channel',
                'website',
                'other'
            ];

            if ($type !== null && $type !== '' &&
                !in_array($type, $allowedTypes, true)) {

                Response::json(400, [
                    'success' => false,
                    'message' => 'Invalid resource type.'
                ]);
            }

            // Validate programming language.
$languageMap = [
    'javascript' => 'JavaScript',
    'python' => 'Python',
    'java' => 'Java',
    'html' => 'HTML & CSS',
    'php' => 'PHP',
    'sql' => 'SQL'
];

if ($language !== null && $language !== '') {
    $languageKey = strtolower($language);

    if (!isset($languageMap[$languageKey])) {
        Response::json(400, [
            'success' => false,
            'message' => 'Invalid programming language.'
        ]);
    }

    $language = $languageMap[$languageKey];
}

            // Retrieve resources from the model.
            $resourceList = $this->resources->getPublishedResources(
                $type,
                $language,
                $search
            );

            Response::json(200, [
                'success' => true,
                'message' => 'Resources retrieved successfully.',
                'total' => count($resourceList),
                'data' => $resourceList
            ]);

        } catch (PDOException $e) {
            error_log('ResourceController Error: ' . $e->getMessage());

            Response::json(500, [
                'success' => false,
                'message' => 'A database error occurred while retrieving resources.'
            ]);
        } catch (\Throwable $e) {
            error_log('ResourceController Error: ' . $e->getMessage());

            Response::json(500, [
                'success' => false,
                'message' => 'An unexpected server error occurred.'
            ]);
        }
    }

    /**
     * GET /api/resources/{id}
     *
     * Retrieve one published resource.
     */
    public function show(int $resourceId): void
    {
        try {
            if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
                header('Allow: GET');

                Response::json(405, [
                    'success' => false,
                    'message' => 'Method not allowed.'
                ]);
            }

            if ($resourceId <= 0) {
                Response::json(400, [
                    'success' => false,
                    'message' => 'Invalid resource ID.'
                ]);
            }

            $resource = $this->resources->getResourceById($resourceId);

            if ($resource === null) {
                Response::json(404, [
                    'success' => false,
                    'message' => 'Resource not found.'
                ]);
            }

            Response::json(200, [
                'success' => true,
                'message' => 'Resource retrieved successfully.',
                'data' => $resource
            ]);

        } catch (PDOException $e) {
            error_log('ResourceController Error: ' . $e->getMessage());

            Response::json(500, [
                'success' => false,
                'message' => 'A database error occurred while retrieving the resource.'
            ]);
        } catch (\Throwable $e) {
            error_log('ResourceController Error: ' . $e->getMessage());

            Response::json(500, [
                'success' => false,
                'message' => 'An unexpected server error occurred.'
            ]);
        }
    }
}