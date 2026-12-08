<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureInstituteContext
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user || ! $user->institute_id) {
            return response()->json([
                'success' => false,
                'message' => 'No institute is assigned to your account.',
            ], 403);
        }

        $institute = $user->institute;
        if (! $institute || $institute->status !== 'active') {
            return response()->json([
                'success' => false,
                'message' => 'Your institute workspace is currently inactive or suspended.',
            ], 403);
        }

        return $next($request);
    }
}
