<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Api\V1\ApiResponse;
use App\Http\Controllers\Controller;
use App\Models\Subject;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SubjectController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $instituteId = $request->user()->institute_id;

        $query = Subject::where('institute_id', $instituteId)
            ->withCount(['teachers', 'schoolClasses'])
            ->orderBy('name');

        if ($request->filled('search')) {
            $search = trim($request->search);
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('code', 'like', "%{$search}%");
            });
        }

        return $this->success($query->get(), 'Subjects retrieved.');
    }

    public function store(Request $request): JsonResponse
    {
        $instituteId = $request->user()->institute_id;

        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'max:150',
                Rule::unique('subjects', 'name')->where(fn ($q) => $q->where('institute_id', $instituteId)),
            ],
            'code' => ['nullable', 'string', 'max:30'],
            'description' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $subject = Subject::create([
            'institute_id' => $instituteId,
            'name' => trim($validated['name']),
            'code' => isset($validated['code']) ? strtoupper(trim($validated['code'])) : null,
            'description' => $validated['description'] ?? null,
            'is_active' => $validated['is_active'] ?? true,
            'created_by' => $request->user()->id,
        ]);

        return $this->created($subject->loadCount(['teachers', 'schoolClasses']), 'Subject added successfully.');
    }

    public function update(Request $request, Subject $subject): JsonResponse
    {
        $instituteId = $request->user()->institute_id;
        if ($subject->institute_id !== $instituteId) {
            return $this->error('Subject not found in your institute.', 404);
        }

        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'max:150',
                Rule::unique('subjects', 'name')
                    ->where(fn ($q) => $q->where('institute_id', $instituteId))
                    ->ignore($subject->id),
            ],
            'code' => ['nullable', 'string', 'max:30'],
            'description' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $subject->update([
            'name' => trim($validated['name']),
            'code' => isset($validated['code']) ? strtoupper(trim($validated['code'])) : null,
            'description' => $validated['description'] ?? null,
            'is_active' => $validated['is_active'] ?? $subject->is_active,
        ]);

        return $this->success($subject->fresh()->loadCount(['teachers', 'schoolClasses']), 'Subject updated successfully.');
    }

    public function destroy(Request $request, Subject $subject): JsonResponse
    {
        if ($subject->institute_id !== $request->user()->institute_id) {
            return $this->error('Subject not found in your institute.', 404);
        }

        $subject->delete();

        return $this->success(null, 'Subject deleted.');
    }
}
