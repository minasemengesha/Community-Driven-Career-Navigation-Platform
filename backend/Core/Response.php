<?php
declare(strict_types=1);

namespace Core;
// This class handles the responses sent back to the frontend.
class Response
{
// Sends a JSON response with the given status code and data.   
public static function json(int $statusCode, array $payload): never
    {
        // Sets the HTTP status code for the response.
        http_response_code($statusCode);
        // Tells the browser that the response contains JSON data.
        header('Content-Type: application/json; charset=utf-8');
        // Converts the response data into JSON and sends it to the frontend.
        echo json_encode($payload, JSON_UNESCAPED_SLASHES);
        // Stops the script after sending the response.
        exit;
    }
}