<?php
declare(strict_types=1);

namespace Controllers;

use Core\Response;
use Models\PromotionModel;
use Models\PromoterProfileModel;
use PDOException;
use RuntimeException;
use Services\OtpService;
use Throwable;

class PromotionController
{
    public function __construct(
        private PromotionModel $promotionModel,
        private PromoterProfileModel $promoterModel
    ) {
    }

        /**
     * GET /api/promotions/homepage
     * Public endpoint for currently active Home Page promotions.
     */
    public function listActiveHomePagePromotions(): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.',
            ]);
            return;
        }

        try {
            $promotions = $this->promotionModel
                ->listActiveHomePagePromotions();

            Response::json(200, [
                'success' => true,
                'message' => 'Homepage promotions retrieved successfully.',
                'total' => count($promotions),
                'data' => $promotions,
            ]);
        } catch (Throwable $e) {
            error_log(
                'Homepage promotions retrieval error: '
                . $e->getMessage()
            );

            Response::json(500, [
                'success' => false,
                'message' => 'Unable to retrieve homepage promotions.',
            ]);
        }
    }

    /**
     * Verify that the current user is an active promoter.
     */
    private function requirePromoter(): int
    {
        $authUser = $_SESSION['auth_user'] ?? null;

        if (
            !is_array($authUser)
            || ($authUser['verified'] ?? false) !== true
        ) {
            Response::json(401, [
                'message' => 'Please log in to continue.',
            ]);
        }

        $userId = 0;

        $userId = (int) (
            $authUser['userId']
            ?? $authUser['id']
            ?? 0
        );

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
     * Verify the current user is an authenticated Customer Support Agent.
     */
    private function requireSupportAgent(): int
    {
        $authUser = $_SESSION['auth_user'] ?? null;
        $userId = is_array($authUser)
            ? (int) ($authUser['userId'] ?? $authUser['id'] ?? 0)
            : 0;
        $roles = is_array($authUser)
            ? ($authUser['roles'] ?? null)
            : null;
        $roles = is_array($roles)
            ? array_values(array_filter(
                $roles,
                static fn($role) => is_string($role) && trim($role) !== ''
            ))
            : [];

        if ($roles === [] && is_array($authUser)) {
            $fallbackRole = $authUser['role'] ?? '';
            $roles = is_string($fallbackRole) ? [$fallbackRole] : [];
        }

        $roles = array_map(
            static fn($role) => OtpService::normalizeRole($role),
            $roles
        );

        if (
            !is_array($authUser)
            || ($authUser['verified'] ?? false) !== true
            || $userId <= 0
        ) {
            Response::json(401, [
                'message' => 'Please log in to continue.',
            ]);
        }

        if (!in_array('customer_support_agent', $roles, true)) {
            Response::json(403, [
                'message' => 'Access denied. Customer Support Agent access is required.',
            ]);
        }

        return $userId;
    }

    /**
     * GET /api/staff/promotion-requests
     */
    public function listForSupportAgent(): void
    {
        $this->requireSupportAgent();

        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            Response::json(405, [
                'message' => 'Method not allowed.',
            ]);
        }

        try {
            Response::json(200, [
                'requests' => $this->promotionModel->listPromotionRequests(),
            ]);
        } catch (Throwable $e) {
            error_log(
                'Support promotion queue error: '
                . $e->getMessage()
            );

            Response::json(500, [
                'message' => 'Unable to load promotion requests.',
            ]);
        }
    }

    /**
     * GET /api/staff/payment-evidence
     */
    public function listPaymentEvidenceForSupportAgent(): void
    {
        $this->requireSupportAgent();

        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            Response::json(405, [
                'message' => 'Method not allowed.',
            ]);
        }

        try {
            Response::json(200, [
                'evidence' => $this->promotionModel->listPaymentEvidence(),
            ]);
        } catch (Throwable $e) {
            error_log(
                'Support payment evidence queue error: '
                . $e->getMessage()
            );

            Response::json(500, [
                'message' => 'Unable to load payment evidence.',
            ]);
        }
    }

    /**
     * POST /api/staff/payment-evidence/{id}/{verify|reject}
     */
    public function decidePaymentEvidenceForSupportAgent(
        string $evidenceId,
        string $action
    ): void {
        $agentId = $this->requireSupportAgent();

        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            Response::json(405, [
                'message' => 'Method not allowed.',
            ]);
        }

        $validatedEvidenceId = filter_var(
            $evidenceId,
            FILTER_VALIDATE_INT,
            ['options' => ['min_range' => 1]]
        );

        if ($validatedEvidenceId === false) {
            Response::json(422, [
                'message' => 'A valid payment evidence ID is required.',
            ]);
        }

        if (!\in_array($action, ['verify', 'reject'], true)) {
            Response::json(422, [
                'message' => 'Action must be verify or reject.',
            ]);
        }

        $data = $this->getJsonInput();
        $noteValue = $data['note'] ?? null;

        if ($noteValue !== null && !\is_string($noteValue)) {
            Response::json(422, [
                'message' => 'Verification note must be text.',
            ]);
        }

        $note = trim($noteValue ?? '');
        if (\strlen($note) > 65535 || strpos($note, "\0") !== false) {
            Response::json(422, [
                'message' => 'Verification note is too long or contains invalid data.',
            ]);
        }
        $note = $note === '' ? null : $note;

        $status = $action === 'verify' ? 'verified' : 'rejected';

        try {
            $result = $this->promotionModel->recordPaymentVerification(
                (int) $validatedEvidenceId,
                $agentId,
                $status,
                $note
            );
        } catch (Throwable $e) {
            error_log(
                'Support payment verification error: '
                . $e->getMessage()
            );

            Response::json(500, [
                'message' => 'Unable to record the payment decision.',
            ]);
        }

        if (!$result['recorded']) {
            if ($result['reason'] === 'not_found') {
                Response::json(404, [
                    'message' => 'Payment evidence not found.',
                ]);
            }

            Response::json(409, [
                'message' => 'This payment evidence has already been decided.',
            ]);
        }

        Response::json(200, [
            'message' => $status === 'verified'
                ? 'Payment evidence verified.'
                : 'Payment evidence rejected.',
            'evidenceId' => (string) $validatedEvidenceId,
            'verificationId' => $result['verificationId'],
            'agentId' => (string) $agentId,
            'verificationStatus' => $status,
            'verificationNote' => $note,
            'verifiedAt' => $result['verifiedAt'],
        ]);
    }

    /**
     * GET /api/staff/payment-evidence/{id}/proof
     */
    public function showPaymentEvidenceProofForSupportAgent(
        string $evidenceId
    ): void {
        $this->requireSupportAgent();

        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            Response::json(405, [
                'message' => 'Method not allowed.',
            ]);
        }

        $validatedEvidenceId = filter_var(
            $evidenceId,
            FILTER_VALIDATE_INT,
            ['options' => ['min_range' => 1]]
        );

        if ($validatedEvidenceId === false) {
            Response::json(422, [
                'message' => 'A valid payment evidence ID is required.',
            ]);
        }

        try {
            $storedPath = $this->promotionModel->getPaymentEvidenceFilePath(
                (int) $validatedEvidenceId
            );
        } catch (Throwable $e) {
            error_log(
                'Support payment evidence file lookup error: '
                . $e->getMessage()
            );

            Response::json(500, [
                'message' => 'Unable to load payment evidence.',
            ]);
        }

        if ($storedPath === null || $storedPath === '') {
            Response::json(404, [
                'message' => 'Payment evidence file not found.',
            ]);
        }

        $storedPath = str_replace('\\', '/', $storedPath);
        if (strpos($storedPath, '/public/uploads/payment-evidence/') === 0) {
            $relativePath = substr($storedPath, 1);
        } elseif (strpos($storedPath, 'public/uploads/payment-evidence/') === 0) {
            $relativePath = $storedPath;
        } elseif (strpos($storedPath, '/uploads/payment-evidence/') === 0) {
            $relativePath = 'public' . $storedPath;
        } elseif (strpos($storedPath, 'uploads/payment-evidence/') === 0) {
            $relativePath = 'public/' . $storedPath;
        } else {
            Response::json(404, [
                'message' => 'Payment evidence file not found.',
            ]);
        }

        $projectRoot = dirname(__DIR__, 2);
        $uploadsRoot = realpath(
            $projectRoot
            . DIRECTORY_SEPARATOR
            . 'public'
            . DIRECTORY_SEPARATOR
            . 'uploads'
        );
        $absolutePath = realpath(
            $projectRoot
            . DIRECTORY_SEPARATOR
            . str_replace('/', DIRECTORY_SEPARATOR, $relativePath)
        );

        if (
            $uploadsRoot === false
            || $absolutePath === false
            || !is_file($absolutePath)
            || !is_readable($absolutePath)
        ) {
            Response::json(404, [
                'message' => 'Payment evidence file not found.',
            ]);
        }

        $uploadsPrefix = rtrim(
            $uploadsRoot,
            DIRECTORY_SEPARATOR
        ) . DIRECTORY_SEPARATOR;
        $pathToCheck = DIRECTORY_SEPARATOR === '\\'
            ? strtolower($absolutePath)
            : $absolutePath;
        $prefixToCheck = DIRECTORY_SEPARATOR === '\\'
            ? strtolower($uploadsPrefix)
            : $uploadsPrefix;

        if (strpos($pathToCheck, $prefixToCheck) !== 0) {
            Response::json(404, [
                'message' => 'Payment evidence file not found.',
            ]);
        }

        $mimeTypes = [
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
        ];
        $mimeType = (new \finfo(FILEINFO_MIME_TYPE))->file($absolutePath);

        if (!is_string($mimeType) || !isset($mimeTypes[$mimeType])) {
            Response::json(415, [
                'message' => 'Payment evidence must be a supported image.',
            ]);
        }

        header('Content-Type: ' . $mimeType);
        header('Content-Disposition: inline; filename="payment-evidence-'
            . (string) $validatedEvidenceId
            . '.'
            . $mimeTypes[$mimeType]
            . '"');
        header('Cache-Control: private, no-store, max-age=0');
        header('X-Content-Type-Options: nosniff');
        readfile($absolutePath);
        exit;
    }

    /**
     * POST /api/staff/promotion-requests/{id}/{approve|reject}
     */
    public function decideForSupportAgent(string $requestId, string $action): void
    {
        $this->requireSupportAgent();

        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            Response::json(405, [
                'message' => 'Method not allowed.',
            ]);
        }

        $validatedRequestId = filter_var(
            $requestId,
            FILTER_VALIDATE_INT,
            ['options' => ['min_range' => 1]]
        );

        if ($validatedRequestId === false) {
            Response::json(422, [
                'message' => 'A valid promotion request ID is required.',
            ]);
        }

        if (!in_array($action, ['approve', 'reject'], true)) {
            Response::json(422, [
                'message' => 'Action must be approve or reject.',
            ]);
        }

        $newStatus = $action === 'approve' ? 'approved' : 'rejected';

        try {
            $result = $this->promotionModel->decidePromotionRequest(
                (int) $validatedRequestId,
                $newStatus
            );
        } catch (Throwable $e) {
            error_log(
                'Support promotion decision error: '
                . $e->getMessage()
            );

            Response::json(500, [
                'message' => 'Unable to update the promotion request.',
            ]);
        }

        if (!$result['updated']) {
            if ($result['currentStatus'] === null) {
                Response::json(404, [
                    'message' => 'Promotion request not found.',
                ]);
            }

            Response::json(409, [
                'message' => 'This promotion request is no longer pending.',
                'promotionStatus' => $result['currentStatus'],
            ]);
        }

        Response::json(200, [
            'message' => 'Promotion request '
                . ($newStatus === 'approved' ? 'approved.' : 'rejected.'),
            'requestId' => (string) $validatedRequestId,
            'promotionStatus' => $newStatus,
        ]);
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
     * POST /api/promoter/payment-evidence
     */
    public function uploadPaymentEvidence(): void
    {
        $userId = $this->requirePromoter();

        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            Response::json(405, [
                'message' => 'Method not allowed.',
            ]);
        }

        $postMaxSize = $this->iniSizeToBytes(
            (string) ini_get('post_max_size')
        );
        $contentLength = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);

        if ($postMaxSize > 0 && $contentLength > $postMaxSize) {
            Response::json(413, [
                'message' => 'The receipt upload exceeds the server request limit.',
            ]);
        }

        if (($_POST['verificationConsent'] ?? null) !== 'true') {
            Response::json(422, [
                'message' => 'Confirm the receipt privacy statement before uploading.',
            ]);
        }

        $requestIdValue = $_POST['promotionRequestId'] ?? null;
        if (!is_string($requestIdValue)) {
            Response::json(422, [
                'message' => 'Select an approved promotion request.',
            ]);
        }

        $requestId = filter_var(
            $requestIdValue,
            FILTER_VALIDATE_INT,
            ['options' => ['min_range' => 1]]
        );

        if ($requestId === false) {
            Response::json(422, [
                'message' => 'A valid promotion request ID is required.',
            ]);
        }

        $file = $_FILES['receipt'] ?? null;
        if (!is_array($file)) {
            Response::json(422, [
                'message' => 'Please select a payment receipt to upload.',
            ]);
        }

        $uploadError = (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE);
        if ($uploadError !== UPLOAD_ERR_OK) {
            if (
                $uploadError === UPLOAD_ERR_INI_SIZE
                || $uploadError === UPLOAD_ERR_FORM_SIZE
            ) {
                Response::json(413, [
                    'message' => 'The receipt must be 5 MB or smaller.',
                ]);
            }

            if ($uploadError === UPLOAD_ERR_NO_FILE) {
                Response::json(422, [
                    'message' => 'Please select a payment receipt to upload.',
                ]);
            }

            Response::json(400, [
                'message' => 'The receipt upload failed. Please try again.',
            ]);
        }

        $temporaryPath = $file['tmp_name'] ?? null;
        if (
            !is_string($temporaryPath)
            || $temporaryPath === ''
            || !is_uploaded_file($temporaryPath)
        ) {
            Response::json(400, [
                'message' => 'The receipt upload could not be validated.',
            ]);
        }

        $maxFileSize = 5 * 1024 * 1024;
        $actualFileSize = @filesize($temporaryPath);
        if (!is_int($actualFileSize) || $actualFileSize <= 0) {
            Response::json(422, [
                'message' => 'The selected receipt is empty or invalid.',
            ]);
        }

        if ($actualFileSize > $maxFileSize) {
            Response::json(413, [
                'message' => 'The receipt must be 5 MB or smaller.',
            ]);
        }

        $mimeExtensions = [
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
        ];
        $mimeType = (new \finfo(FILEINFO_MIME_TYPE))->file($temporaryPath);
        $imageInfo = @getimagesize($temporaryPath);

        if (
            !is_string($mimeType)
            || !isset($mimeExtensions[$mimeType])
            || !is_array($imageInfo)
            || ($imageInfo['mime'] ?? null) !== $mimeType
        ) {
            Response::json(415, [
                'message' => 'Use a valid PNG, JPG, or WebP receipt image.',
            ]);
        }

        $imageWidth = (int) ($imageInfo[0] ?? 0);
        $imageHeight = (int) ($imageInfo[1] ?? 0);
        $maxImageDimension = 8000;
        $maxImagePixels = 12 * 1024 * 1024;

        if (
            $imageWidth <= 0
            || $imageHeight <= 0
            || $imageWidth > $maxImageDimension
            || $imageHeight > $maxImageDimension
            || $imageWidth > intdiv($maxImagePixels, $imageHeight)
        ) {
            Response::json(413, [
                'message' => 'The receipt image dimensions exceed the supported limit.',
            ]);
        }

        if (function_exists('gd_info') && function_exists('imagecreatefromstring')) {
            $gdFeatures = gd_info();
            $gdSupportKey = [
                'image/jpeg' => 'JPEG Support',
                'image/png' => 'PNG Support',
                'image/webp' => 'WebP Support',
            ][$mimeType];

            if (!empty($gdFeatures[$gdSupportKey])) {
                $imageContents = @file_get_contents($temporaryPath);
                $decodedImage = is_string($imageContents)
                    ? @imagecreatefromstring($imageContents)
                    : false;
                unset($imageContents);

                if ($decodedImage === false) {
                    Response::json(415, [
                        'message' => 'The receipt image could not be decoded.',
                    ]);
                }

                $decodedWidth = imagesx($decodedImage);
                $decodedHeight = imagesy($decodedImage);
                imagedestroy($decodedImage);

                if (
                    $decodedWidth !== $imageWidth
                    || $decodedHeight !== $imageHeight
                ) {
                    Response::json(415, [
                        'message' => 'The receipt image is invalid.',
                    ]);
                }
            }
        }

        $projectRoot = dirname(__DIR__, 2);
        $uploadsRoot = realpath(
            $projectRoot
            . DIRECTORY_SEPARATOR
            . 'public'
            . DIRECTORY_SEPARATOR
            . 'uploads'
        );

        if ($uploadsRoot === false) {
            Response::json(500, [
                'message' => 'Receipt storage is temporarily unavailable.',
            ]);
        }

        $uploadDirectory = $uploadsRoot
            . DIRECTORY_SEPARATOR
            . 'payment-evidence';

        try {
            if (is_link($uploadDirectory)) {
                throw new RuntimeException(
                    'Payment evidence storage must not be a symbolic link.'
                );
            }

            if (
                !is_dir($uploadDirectory)
                && !@mkdir($uploadDirectory, 0750)
                && !is_dir($uploadDirectory)
            ) {
                throw new RuntimeException(
                    'Payment evidence storage could not be created.'
                );
            }

            $resolvedUploadDirectory = realpath($uploadDirectory);
            if (
                $resolvedUploadDirectory === false
                || !is_dir($resolvedUploadDirectory)
            ) {
                throw new RuntimeException(
                    'Payment evidence storage could not be resolved.'
                );
            }

            $filename = bin2hex(random_bytes(16))
                . '.'
                . $mimeExtensions[$mimeType];
            $absolutePath = $resolvedUploadDirectory
                . DIRECTORY_SEPARATOR
                . $filename;

            if (!@move_uploaded_file($temporaryPath, $absolutePath)) {
                throw new RuntimeException(
                    'Payment receipt could not be stored.'
                );
            }

            $storedPath = '/public/uploads/payment-evidence/' . $filename;
            $result = $this->promotionModel->createPaymentEvidence(
                (int) $requestId,
                $userId,
                $storedPath
            );

            if (!$result['created']) {
                if (is_file($absolutePath) && !@unlink($absolutePath)) {
                    error_log('Unable to remove an unassociated payment receipt.');
                }

                if ($result['reason'] === 'not_found') {
                    Response::json(404, [
                        'message' => 'Approved promotion request not found.',
                    ]);
                }

                if ($result['reason'] === 'not_eligible') {
                    Response::json(409, [
                        'message' => 'Only approved paid promotion requests can receive payment evidence.',
                    ]);
                }

                Response::json(409, [
                    'message' => 'A pending or verified receipt already exists for this request.',
                ]);
            }

            Response::json(201, [
                'message' => 'Payment receipt uploaded successfully and is awaiting verification.',
                'evidenceId' => (string) $result['evidenceId'],
                'promotionRequestId' => (string) $requestId,
                'uploadedAt' => $result['uploadedAt'],
            ]);
        } catch (Throwable $e) {
            if (isset($absolutePath) && is_file($absolutePath)) {
                if (!@unlink($absolutePath)) {
                    error_log('Unable to clean up a failed payment receipt upload.');
                }
            }

            error_log(
                'Promoter payment receipt upload error: '
                . $e->getMessage()
            );

            Response::json(500, [
                'message' => 'The receipt could not be saved. Please try again.',
            ]);
        }
    }

    private function iniSizeToBytes(string $value): int
    {
        if (!preg_match('/^\s*(\d+(?:\.\d+)?)\s*([KMG]?)\s*$/i', $value, $matches)) {
            return 0;
        }

        $multiplier = match (strtolower($matches[2])) {
            'g' => 1024 * 1024 * 1024,
            'm' => 1024 * 1024,
            'k' => 1024,
            default => 1,
        };

        return (int) ((float) $matches[1] * $multiplier);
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
