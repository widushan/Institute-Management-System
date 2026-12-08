<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Api\V1\ApiResponse;
use App\Http\Controllers\Controller;
use App\Models\Grade;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class GradeController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $instituteId = $request->user()->institute_id;

        $query = Grade::where('institute_id', $instituteId)
            ->withCount(['teachers', 'schoolClasses'])
            ->orderBy('level_order')
            ->orderBy('name');

        if ($request->filled('search')) {
            $search = trim($request->search);
            $query->where('name', 'like', "%{$search}%");
        }

        return $this->success($query->get(), 'Grades retrieved.');
    }

    public function store(Request $request): JsonResponse
    {
        $instituteId = $request->user()->institute_id;

        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'max:150',
                Rule::unique('grades', 'name')->where(fn ($q) => $q->where('institute_id', $instituteId)),
            ],
            'level_order' => ['nullable', 'integer', 'min:0', 'max:999'],
            'description' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $grade = Grade::create([
            'institute_id' => $instituteId,
            'name' => trim($validated['name']),
            'level_order' => $validated['level_order'] ?? 0,
            'description' => $validated['description'] ?? null,
            'is_active' => $validated['is_active'] ?? true,
            'created_by' => $request->user()->id,
        ]);

        return $this->created($grade->loadCount(['teachers', 'schoolClasses']), 'Grade added successfully.');
    }

    public function update(Request $request, Grade $grade): JsonResponse
    {
        $instituteId = $request->user()->institute_id;
        if ($grade->institute_id !== $instituteId) {
            return $this->error('Grade not found in your institute.', 404);
        }

        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'max:150',
                Rule::unique('grades', 'name')
                    ->where(fn ($q) => $q->where('institute_id', $instituteId))
                    ->ignore($grade->id),
            ],
            'level_order' => ['nullable', 'integer', 'min:0', 'max:999'],
            'description' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $grade->update([
            'name' => trim($validated['name']),
            'level_order' => $validated['level_order'] ?? $grade->level_order,
            'description' => $validated['description'] ?? null,
            'is_active' => $validated['is_active'] ?? $grade->is_active,
        ]);

        return $this->success($grade->fresh()->loadCount(['teachers', 'schoolClasses']), 'Grade updated successfully.');
    }

    public function destroy(Request $request, Grade $grade): JsonResponse
    {
        if ($grade->institute_id !== $request->user()->institute_id) {
            return $this->error('Grade not found in your institute.', 404);
        }

        $grade->delete();

        return $this->success(null, 'Grade deleted.');
    }
}
