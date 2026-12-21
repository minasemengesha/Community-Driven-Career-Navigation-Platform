
<?php

declare(strict_types=1);

namespace Controllers;

use Core\Response;
use Models\PromotionModel;
use Models\PromoterProfileModel;
use Services\PromotionService;
use PDOException;
use InvalidArgumentException;
use RuntimeException;
use Throwable;

class PromotionController
{
    public function __construct(
        private PromotionService $promotionService,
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
                'success' => false,
                'message' => 'Please log in to continue.'
            ]);
        }

        if (!$this->promoterModel->isActivePromoter($userId)) {
            Response::json(403, [
                'success' => false,
                'message' => 'An active promoter account is required.'
            ]);
        }

        return $userId;
    }

    /**
     * Read JSON data sent by the frontend.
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

        } catch (\JsonException $e) {
            Response::json(400, [
                'success' => false,
                'message' => 'Invalid JSON request.'
            ]);
        }

        if (!is_array($data)) {
            Response::json(400, [
                'success' => false,
                'message' => 'Invalid request data.'
            ]);
        }

        return $data;
    }

    /**
     * GET /api/promotions/packages
     *
     * Retrieve active promotion packages.
     */
    public function packages(): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            header('Allow: GET');

            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.'
            ]);
        }

        // Only active promoters can access promotion packages.
        $this->requirePromoter();

        try {
            $packages = $this->promotionModel->getActivePackages();

            Response::json(200, [
                'success' => true,
                'message' => 'Promotion packages retrieved successfully.',
                'data' => $packages
            ]);

        } catch (Throwable $e) {
            error_log(
                'PromotionController packages error: '
                . $e->getMessage()
            );

            Response::json(500, [
                'success' => false,
                'message' => 'Unable to retrieve promotion packages.'
            ]);
        }
    }

    /**
     * POST /api/promotions
     *
     * Submit a new promotion request.
     */
    public function store(): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            header('Allow: POST');

            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.'
            ]);
        }

        // Confirm that the user is an active promoter.
        $userId = $this->requirePromoter();

        // Read the submitted JSON data.
        $input = $this->getJsonInput();

        try {

            // Validate and process the request.
            $result = $this->promotionService->submitPromotion(
                $userId,
                $input
            );

            // Return successful submission.
            Response::json(201, [
                'success' => true,
                'message' => 'Your promotion request was submitted successfully.',
                'data' => $result
            ]);

        } catch (InvalidArgumentException $e) {

            Response::json(422, [
                'success' => false,
                'message' => $e->getMessage()
            ]);

        } catch (PDOException $e) {

            error_log(
                'Promotion database error: '
                . $e->getMessage()
            );

            Response::json(500, [
                'success' => false,
                'message' => 'A database error occurred while submitting your promotion.'
            ]);

        } catch (RuntimeException $e) {

            Response::json(422, [
                'success' => false,
                'message' => $e->getMessage()
            ]);

        } catch (Throwable $e) {

            error_log(
                'Promotion submission error: '
                . $e->getMessage()
            );

            Response::json(500, [
                'success' => false,
                'message' => 'An unexpected error occurred. Please try again later.'
            ]);
        }
    }
}
