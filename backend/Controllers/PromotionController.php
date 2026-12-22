
<?php

declare(strict_types=1);

namespace Controllers;

use Core\Response;
use Models\PromotionModel;
use Models\PromoterProfileModel;
use PDOException;
use RuntimeException;
use Throwable;

class PromotionController
{
    public function __construct(
        private PromotionModel $promotionModel,
        private PromoterProfileModel $promoterModel
    ) {
    }

    /**
     * Verify that the current user is an active promoter.
     */
    private function requirePromoter(): int
    {
        $authUser = $_SESSION['auth_user'] ?? null;

        $userId = 0;

        if (is_array($authUser)) {
            $userId = (int) (
                $authUser['userId']
                ?? $authUser['id']
                ?? 0
            );
        }

        if ($userId <= 0) {
            Response::json(401, [
                'message' => 'Please log in to continue.',
            ]);
        }

        if (!$this->promoterModel->isActivePromoter($userId)) {
            Response::json(403, [
                'message' => 'Access denied. Promoter account required.',
            ]);
        }

        return $userId;
    }

    /**
     * Read and validate JSON request data.
     */
    private function getJsonInput(): array
    {
        $rawInput = file_get_contents('php://input');

        try {
            $data = json_decode(
                $rawInput ?: '',
                true,
                512,
                JSON_THROW_ON_ERROR
            );
        } catch (\JsonException) {
            Response::json(400, [
                'message' => 'Invalid JSON request.',
            ]);
        }

        if (!is_array($data)) {
            Response::json(400, [
                'message' => 'Invalid JSON request.',
            ]);
        }

        return $data;
    }

    /**
     * POST /api/promoter/promotions
     */
    public function create(): void
    {
        $userId = $this->requirePromoter();

        $data = $this->getJsonInput();

        // 1. Read submitted values.
        $resourceName = trim((string) ($data['resourceName'] ?? ''));
        $resourceUrl = trim((string) ($data['resourceUrl'] ?? ''));
        $resourceType = (string) ($data['resourceType'] ?? '');
        $topic = trim((string) ($data['topic'] ?? ''));
        $accessType = (string) ($data['accessType'] ?? '');
        $description = trim((string) ($data['description'] ?? ''));
        $promotionOption = (string) ($data['promotionOption'] ?? '');
        $customLevel = $data['customLevel'] ?? null;

        $confirmRequirements = filter_var(
            $data['confirmRequirements'] ?? false,
            FILTER_VALIDATE_BOOLEAN
        );

        // 2. Validate resource name.
        if (
            $resourceName === ''
            || mb_strlen($resourceName) > 120
        ) {
            Response::json(422, [
                'message' => 'Resource name is required and must not exceed 120 characters.',
            ]);
        }

        // 3. Validate resource URL.
        if (
            !filter_var($resourceUrl, FILTER_VALIDATE_URL)
            || !in_array(
                strtolower((string) parse_url($resourceUrl, PHP_URL_SCHEME)),
                ['http', 'https'],
                true
            )
        ) {
            Response::json(422, [
                'message' => 'Enter a valid website or YouTube URL.',
            ]);
        }

        // 4. Validate resource type.
        if (!in_array($resourceType, ['website', 'youtube'], true)) {
            Response::json(422, [
                'message' => 'Select a valid resource type.',
            ]);
        }

        // 5. Validate topic.
        $allowedTopics = [
            'JavaScript',
            'Python',
            'Java',
            'HTML & CSS',
            'PHP',
            'SQL',
            'Other programming topic',
        ];

        if (!in_array($topic, $allowedTopics, true)) {
            Response::json(422, [
                'message' => 'Select a valid programming topic.',
            ]);
        }

        // 6. Validate access type.
        if (!in_array($accessType, ['free', 'paid'], true)) {
            Response::json(422, [
                'message' => 'Select whether the resource is free or paid.',
            ]);
        }

        // 7. Validate description.
        if (mb_strlen($description) > 600) {
            Response::json(422, [
                'message' => 'Description must not exceed 600 characters.',
            ]);
        }

        // 8. Validate promotion package.
        if ($promotionOption === '') {
            Response::json(422, [
                'message' => 'Please select a promotion package.',
            ]);
        }

        // 9. Validate requirements confirmation.
        if (!$confirmRequirements) {
            Response::json(422, [
                'message' => 'Please confirm that you agree to the promotion requirements.',
            ]);
        }

        // 10. Save the resource and promotion request.
        try {
            $promotionRequestId = $this->promotionModel
                ->createPromotionRequest(
                    $userId,
                    [
                        'resourceName' => $resourceName,
                        'resourceUrl' => $resourceUrl,
                        'resourceType' => $resourceType,
                        'topic' => $topic,
                        'accessType' => $accessType,
                        'description' => $description,
                        'promotionOption' => $promotionOption,
                        'customLevel' => $customLevel,
                    ]
                );

            Response::json(201, [
                'message' => 'Promotion request submitted successfully. It is waiting for review.',
                'promotionRequestId' => $promotionRequestId,
            ]);

        } catch (PDOException $e) {
            error_log(
                'PromotionController Database Error: '
                . $e->getMessage()
            );

            Response::json(500, [
                'message' => 'Could not submit your promotion request. Please try again.',
            ]);

        } catch (RuntimeException $e) {
            Response::json(422, [
                'message' => $e->getMessage(),
            ]);

        } catch (Throwable $e) {
            error_log(
                'PromotionController Error: '
                . $e->getMessage()
            );

            Response::json(500, [
                'message' => 'An unexpected error occurred. Please try again.',
            ]);
        }
    }
}
