<?php

namespace Tests\Unit;

use App\Services\MediaStorageService;
use Illuminate\Http\Client\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class MediaStorageServiceTest extends TestCase
{
    public function test_falls_back_to_local_public_disk_when_cloudinary_not_configured(): void
    {
        Storage::fake('public');
        Config::set('services.cloudinary', [
            'url' => null,
            'cloud_name' => null,
            'api_key' => null,
            'api_secret' => null,
            'folder' => 'instivra',
        ]);

        $service = new MediaStorageService;
        $this->assertFalse($service->isCloudinaryEnabled());

        $tinyPng = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==');
        $file = UploadedFile::fake()->createWithContent('logo.png', $tinyPng);

        $stored = $service->storeImage($file, 'institutes/logos');
        $this->assertStringStartsWith('institutes/logos/', $stored);
        Storage::disk('public')->assertExists($stored);

        $service->delete($stored);
        Storage::disk('public')->assertMissing($stored);
    }

    public function test_uploads_and_deletes_via_cloudinary_when_configured(): void
    {
        Config::set('services.cloudinary', [
            'url' => null,
            'cloud_name' => 'demo-cloud',
            'api_key' => '1234567890',
            'api_secret' => 'super-secret',
            'folder' => 'instivra',
        ]);

        $expectedUrl = 'https://res.cloudinary.com/demo-cloud/image/upload/v1734000000/instivra/institutes/logos/abc123.png';

        Http::fake([
            'https://api.cloudinary.com/v1_1/demo-cloud/image/upload' => Http::response([
                'secure_url' => $expectedUrl,
                'public_id' => 'instivra/institutes/logos/abc123',
            ], 200),
            'https://api.cloudinary.com/v1_1/demo-cloud/image/destroy' => Http::response([
                'result' => 'ok',
            ], 200),
        ]);

        $service = new MediaStorageService;
        $this->assertTrue($service->isCloudinaryEnabled());

        $tinyPng = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==');
        $file = UploadedFile::fake()->createWithContent('logo.png', $tinyPng);

        $url = $service->storeImage($file, 'institutes/logos');
        $this->assertSame($expectedUrl, $url);

        // Reuse remote URL without copying locally
        $this->assertSame($expectedUrl, $service->copyOrReuse($expectedUrl, 'institutes/logos'));

        // Public ID extraction and deletion
        $this->assertSame('instivra/institutes/logos/abc123', $service->extractCloudinaryPublicId($expectedUrl));
        $service->delete($expectedUrl);

        Http::assertSent(fn (Request $req) => $req->url() === 'https://api.cloudinary.com/v1_1/demo-cloud/image/upload');
        Http::assertSent(fn (Request $req) => $req->url() === 'https://api.cloudinary.com/v1_1/demo-cloud/image/destroy'
            && $req['public_id'] === 'instivra/institutes/logos/abc123');
    }

    public function test_parses_single_line_cloudinary_url_fallback(): void
    {
        Config::set('services.cloudinary', [
            'url' => 'cloudinary://mykey:mysecret@mycloud',
            'cloud_name' => null,
            'api_key' => null,
            'api_secret' => null,
            'folder' => 'instivra',
        ]);

        $service = new MediaStorageService;
        $cfg = $service->cloudinaryConfig();

        $this->assertNotNull($cfg);
        $this->assertSame('mycloud', $cfg['cloud_name']);
        $this->assertSame('mykey', $cfg['api_key']);
        $this->assertSame('mysecret', $cfg['api_secret']);
    }
}
