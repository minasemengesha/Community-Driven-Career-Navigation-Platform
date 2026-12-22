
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
    ): array {

        if ($userId <= 0) {
            throw new RuntimeException(
                'You must log in before submitting a promotion.'
            );
        }

        // Validate the confirmation checkbox.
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

        // Validate resource information.
        $resource = $this->validateResource($input);

        // Resolve the selected promotion package.
        $package = $this->resolvePackage($input);

        // Save using the database Model.
        return $this->promotionModel->createPromotionRequest(
            $userId,
            (int) $package['packageId'],
            $resource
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

        // URL validation.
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

    /**
     * Resolve the selected plan using server-controlled
     * package records. Never trust frontend prices.
     */
    private function resolvePackage(array $input): array
    {
        $option = trim(
            (string) ($input['promotionOption'] ?? '')
        );

        $packages = [
            'browse-level-1' => 'Browse Page - Level 1',
            'browse-level-2' => 'Browse Page - Level 2',
            'browse-level-3' => 'Browse Page - Level 3',

            'home-1-week' => 'Home Page - 1 week',
            'home-1-month' => 'Home Page - 1 month',
            'home-3-months' => 'Home Page - 3 months',
            'home-6-months' => 'Home Page - 6 months',
            'home-1-year' => 'Home Page - 1 year',

            'popup-1-week' => 'Popup - 1 week',
            'popup-1-month' => 'Popup - 1 month',
            'popup-3-months' => 'Popup - 3 months',
            'popup-6-months' => 'Popup - 6 months',
            'popup-1-year' => 'Popup - 1 year'
        ];

        // Handle custom Browse Page levels.
        if ($option === 'browse-custom') {

            $level = filter_var(
                $input['customBrowseLevel'] ?? null,
                FILTER_VALIDATE_INT
            );

            if ($level === false || $level < 4 || $level > 24) {
                throw new InvalidArgumentException(
                    'Browse Page custom level must be between 4 and 24.'
                );
            }

            $packageName = 'Browse Page - Level ' . $level;

        } elseif (isset($packages[$option])) {

            $packageName = $packages[$option];

        } else {

            throw new InvalidArgumentException(
                'Please select a valid promotion option.'
            );
        }

        // Get the active package and its actual database price.
        $package = $this->promotionModel
            ->getActivePackageByName($packageName);

        if (!$package) {
            throw new RuntimeException(
                'The selected promotion package is not configured or is currently unavailable. Please contact the administrator.'
            );
        }

        return $package;
    }
}
