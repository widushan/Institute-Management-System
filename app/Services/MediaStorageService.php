<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

class MediaStorageService
{
    /**
     * Resolve Cloudinary credentials from individual env keys or CLOUDINARY_URL.
     *
     * @return array{cloud_name: string, api_key: string, api_secret: string, folder: string}|null
     */
    public function cloudinaryConfig(): ?array
    {
        $cloudName = trim((string) config('services.cloudinary.cloud_name', ''));
        $apiKey = trim((string) config('services.cloudinary.api_key', ''));
        $apiSecret = trim((string) config('services.cloudinary.api_secret', ''));
        $folder = trim((string) config('services.cloudinary.folder', 'instivra'), '/');

        // Fallback: parse single-line CLOUDINARY_URL=cloudinary://api_key:api_secret@cloud_name
        if (($cloudName === '' || $apiKey === '' || $apiSecret === '') && config('services.cloudinary.url')) {
            $parsed = parse_url((string) config('services.cloudinary.url'));
            if (is_array($parsed)) {
                $cloudName = $cloudName !== '' ? $cloudName : (string) ($parsed['host'] ?? '');
                $apiKey = $apiKey !== '' ? $apiKey : (string) ($parsed['user'] ?? '');
                $apiSecret = $apiSecret !== '' ? $apiSecret : (string) ($parsed['pass'] ?? '');
            }
        }

        if ($cloudName === '' || $apiKey === '' || $apiSecret === '') {
            return null;
        }

        return [
            'cloud_name' => $cloudName,
            'api_key' => $apiKey,
            'api_secret' => $apiSecret,
            'folder' => $folder !== '' ? $folder : 'instivra',
        ];
    }

    public function isCloudinaryEnabled(): bool
    {
        return $this->cloudinaryConfig() !== null;
    }

    /**
     * Store an uploaded image to Cloudinary when configured (production / Render),
     * or fall back seamlessly to the local `public` disk during local dev / testing.
     *
     * Returns either a permanent HTTPS Cloudinary URL or a relative `public` disk path.
     */
    public function storeImage(UploadedFile $file, string $subFolder): string
    {
        $cleanSubFolder = trim($subFolder, '/');
        $cfg = $this->cloudinaryConfig();

        if (! $cfg) {
            return $file->store($cleanSubFolder, 'public');
        }

        $folder = $cfg['folder'] . '/' . $cleanSubFolder;
        $timestamp = (string) time();

        // Cloudinary signed upload signature: alphabetically sorted params + api_secret -> SHA-1
        $paramsToSign = [
            'folder' => $folder,
            'timestamp' => $timestamp,
        ];
        ksort($paramsToSign);
        $signatureString = collect($paramsToSign)
            ->map(fn ($value, $key) => "{$key}={$value}")
            ->implode('&') . $cfg['api_secret'];
        $signature = sha1($signatureString);

        $endpoint = "https://api.cloudinary.com/v1_1/{$cfg['cloud_name']}/image/upload";

        $contents = file_get_contents($file->getRealPath());
        if ($contents === false) {
            throw new RuntimeException('Unable to read uploaded image file.');
        }

        $response = Http::timeout(25)
            ->acceptJson()
            ->attach('file', $contents, $file->getClientOriginalName() ?: ('upload.' . ($file->extension() ?: 'png')))
            ->post($endpoint, [
                'api_key' => $cfg['api_key'],
                'timestamp' => $timestamp,
                'folder' => $folder,
                'signature' => $signature,
            ]);

        if (! $response->successful()) {
            $errMsg = $response->json('error.message') ?? ('HTTP ' . $response->status());
            throw new RuntimeException("Cloudinary image upload failed: {$errMsg}");
        }

        $secureUrl = $response->json('secure_url');
        if (! is_string($secureUrl) || $secureUrl === '') {
            throw new RuntimeException('Cloudinary did not return a secure_url.');
        }

        return $secureUrl;
    }

    /**
     * Copy a local image to a target folder, or reuse a remote HTTPS URL directly
     * (e.g. when registering an Institute from an Onboarding Submission).
     */
    public function copyOrReuse(?string $existingPathOrUrl, string $targetSubFolder): ?string
    {
        if (! $existingPathOrUrl) {
            return null;
        }

        if (str_starts_with($existingPathOrUrl, 'http://') || str_starts_with($existingPathOrUrl, 'https://')) {
            return $existingPathOrUrl;
        }

        if (Storage::disk('public')->exists($existingPathOrUrl)) {
            $ext = pathinfo($existingPathOrUrl, PATHINFO_EXTENSION);
            $newPath = trim($targetSubFolder, '/') . '/' . Str::uuid() . ($ext ? ".{$ext}" : '');
            Storage::disk('public')->copy($existingPathOrUrl, $newPath);

            return $newPath;
        }

        return null;
    }

    /**
     * Safely delete a stored image from either Cloudinary or local `public` disk.
     * Failures are reported but never interrupt user-facing flows.
     */
    public function delete(?string $pathOrUrl): void
    {
        if (! $pathOrUrl) {
            return;
        }

        if (str_starts_with($pathOrUrl, 'http://') || str_starts_with($pathOrUrl, 'https://')) {
            $this->deleteFromCloudinary($pathOrUrl);

            return;
        }

        try {
            if (Storage::disk('public')->exists($pathOrUrl)) {
                Storage::disk('public')->delete($pathOrUrl);
            }
        } catch (\Throwable $e) {
            report($e);
        }
    }

    private function deleteFromCloudinary(string $url): void
    {
        $cfg = $this->cloudinaryConfig();
        if (! $cfg || ! str_contains($url, 'res.cloudinary.com')) {
            return;
        }

        $publicId = $this->extractCloudinaryPublicId($url);
        if (! $publicId) {
            return;
        }

        try {
            $timestamp = (string) time();
            $signature = sha1("public_id={$publicId}&timestamp={$timestamp}{$cfg['api_secret']}");

            Http::timeout(15)
                ->asForm()
                ->acceptJson()
                ->post("https://api.cloudinary.com/v1_1/{$cfg['cloud_name']}/image/destroy", [
                    'public_id' => $publicId,
                    'api_key' => $cfg['api_key'],
                    'timestamp' => $timestamp,
                    'signature' => $signature,
                ]);
        } catch (\Throwable $e) {
            report($e);
        }
    }

    /**
     * Extract Cloudinary public_id from a delivery URL like:
     * https://res.cloudinary.com/<cloud>/image/upload/v1734000000/instivra/institutes/logos/abc123.webp
     */
    public function extractCloudinaryPublicId(string $url): ?string
    {
        $path = parse_url($url, PHP_URL_PATH);
        if (! is_string($path)) {
            return null;
        }

        $marker = '/image/upload/';
        $pos = strpos($path, $marker);
        if ($pos === false) {
            return null;
        }

        $afterUpload = substr($path, $pos + strlen($marker));
        // Strip optional version prefix like v1734000000/
        $afterUpload = preg_replace('#^v\d+/#', '', $afterUpload) ?? $afterUpload;
        // Strip file extension
        $publicId = preg_replace('/\.[^.\/]+$/', '', $afterUpload);

        return is_string($publicId) && $publicId !== '' ? $publicId : null;
    }
}
