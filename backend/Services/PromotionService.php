<?php

declare(strict_types=1);

namespace Services;

use Models\PromotionModel;
use InvalidArgumentException;
use RuntimeException;

class PromotionService
{
    private PromotionModel $promotionModel;

    public function __construct(PromotionModel $promotionModel)
    {
        $this->promotionModel = $promotionModel;
    }

    /**
     * Submit a validated promotion request.
     */
public function submitPromotion(
    int $userId,
    array $input
): int {

    if ($userId <= 0) {
        throw new RuntimeException(
            'You must log in before submitting a promotion.'
        );
    }

    if (
        !isset($input['confirmRequirements']) ||
        !in_array(
            $input['confirmRequirements'],
            [true, 1, '1', 'on', 'true'],
            true
        )
    ) {
        throw new InvalidArgumentException(
            'Please confirm the promotion requirements.'
        );
    }

    $resource = $this->validateResource($input);

    $data = array_merge($resource, [
        'resourceName' => $resource['title'],
        'topic' => $resource['topicName'],
        'promotionOption' => $input['promotionOption'] ?? '',
        'customLevel' => $input['customBrowseLevel'] ?? null
    ]);

    return $this->promotionModel->createPromotionRequest(
        $userId,
        $data
    );
}

    /**
     * Validate and normalize resource information.
     */
    private function validateResource(array $input): array
    {
        $title = trim(
            (string) ($input['resourceName'] ?? '')
        );

        $url = trim(
            (string) ($input['resourceUrl'] ?? '')
        );

        $resourceType = trim(
            (string) ($input['resourceType'] ?? '')
        );

        $topic = trim(
            (string) ($input['topic'] ?? '')
        );

        $accessType = trim(
            (string) ($input['accessType'] ?? '')
        );

        $description = trim(
            (string) ($input['description'] ?? '')
        );

        // Resource name validation.
        if (
            $title === '' ||
            strlen($title) > 120
        ) {
            throw new InvalidArgumentException(
                'Resource name is required and must not exceed 120 characters.'
            );
        }

      // Makes sure the resource URL is valid and uses HTTP or HTTPS.
        if (
            !filter_var($url, FILTER_VALIDATE_URL) ||
            !in_array(
                strtolower((string) parse_url($url, PHP_URL_SCHEME)),
                ['http', 'https'],
                true
            ) ||
            !filter_var(parse_url($url, PHP_URL_HOST), FILTER_VALIDATE_DOMAIN)
        ) {
            throw new InvalidArgumentException(
                'Please provide a valid HTTP or HTTPS resource URL.'
            );
        }

        // Normalize the resource type.
        $resourceTypes = [
            'website' => 'website',
            'youtube' => 'youtube_channel'
        ];
// Checks that the user has confirmed the promotion requirements.
        if (!isset($resourceTypes[$resourceType])) {
            throw new InvalidArgumentException(
                'Please select a valid resource type.'
            );
        }

        // Validate topic.
        if (
            $topic === '' ||
            strlen($topic) > 120
        ) {
            throw new InvalidArgumentException(
                'Please select a valid programming topic.'
            );
        }

        // Validate learner access.
        if (!in_array($accessType, ['free', 'paid'], true)) {
            throw new InvalidArgumentException(
                'Please select a valid learner access type.'
            );
        }

        // Validate description.
        if (strlen($description) > 600) {
            throw new InvalidArgumentException(
                'Description must not exceed 600 characters.'
            );
        }

        // Assign a category based on resource type.
        $categoryName = $resourceType === 'website'
            ? 'Educational Website'
            : 'YouTube Channel';

        return [
            'title' => $title,
            'resourceUrl' => $url,
            'resourceType' => $resourceTypes[$resourceType],
            'topicName' => $topic,
            'categoryName' => $categoryName,
            'accessType' => $accessType,
            'description' => $description !== ''
                ? $description
                : null
        ];
    }
}
