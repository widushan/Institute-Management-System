<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Api\V1\ApiResponse;
use App\Http\Controllers\Controller;
use App\Models\ClassPaymentType;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ClassPaymentTypeController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $instituteId = $request->user()->institute_id;

        $query = ClassPaymentType::where('institute_id', $instituteId)
            ->with([
                'schoolClass:id,name,grade_id,subject_id,teacher_id',
                'schoolClass.grade:id,name',
                'schoolClass.subject:id,name',
                'schoolClass.teacher:id,title,full_name',
            ])
            ->latest();

        if ($request->filled('search')) {
            $search = trim($request->search);
            $query->whereHas('schoolClass', fn ($q) => $q->where('name', 'like', "%{$search}%"));
        }

        return $this->success($query->get(), 'Class payment types retrieved.');
    }

    public function store(Request $request): JsonResponse
    {
        $instituteId = $request->user()->institute_id;

        $validated = $request->validate([
            'school_class_id' => [
                'required',
                Rule::exists('school_classes', 'id')->where(fn ($q) => $q->where('institute_id', $instituteId)),
                Rule::unique('class_payment_types', 'school_class_id')->where(fn ($q) => $q->where('institute_id', $instituteId)),
            ],
            'full_card_amount' => ['required', 'numeric', 'min:0'],
            'half_card_amount' => ['required', 'numeric', 'min:0'],
            'currency' => ['nullable', 'string', 'max:10'],
        ], [
            'school_class_id.unique' => 'Payment types have already been configured for this class. Please edit the existing record.',
        ]);

        $paymentType = ClassPaymentType::create([
            'institute_id' => $instituteId,
            'school_class_id' => $validated['school_class_id'],
            'full_card_amount' => $validated['full_card_amount'],
            'half_card_amount' => $validated['half_card_amount'],
            'free_card_amount' => 0.00,
            'currency' => $validated['currency'] ?? 'LKR',
            'created_by' => $request->user()->id,
        ]);

        return $this->created(
            $paymentType->load([
                'schoolClass:id,name,grade_id,subject_id,teacher_id',
                'schoolClass.grade:id,name',
                'schoolClass.subject:id,name',
                'schoolClass.teacher:id,title,full_name',
            ]),
            'Class payment types saved successfully.'
        );
    }

    public function update(Request $request, ClassPaymentType $classPaymentType): JsonResponse
    {
        $instituteId = $request->user()->institute_id;
        if ($classPaymentType->institute_id !== $instituteId) {
            return $this->error('Payment type configuration not found in your institute.', 404);
        }

        $validated = $request->validate([
            'full_card_amount' => ['required', 'numeric', 'min:0'],
            'half_card_amount' => ['required', 'numeric', 'min:0'],
            'currency' => ['nullable', 'string', 'max:10'],
        ]);

        $classPaymentType->update([
            'full_card_amount' => $validated['full_card_amount'],
            'half_card_amount' => $validated['half_card_amount'],
            'free_card_amount' => 0.00,
            'currency' => $validated['currency'] ?? $classPaymentType->currency,
        ]);

        return $this->success(
            $classPaymentType->fresh()->load([
                'schoolClass:id,name,grade_id,subject_id,teacher_id',
                'schoolClass.grade:id,name',
                'schoolClass.subject:id,name',
                'schoolClass.teacher:id,title,full_name',
            ]),
            'Class payment types updated successfully.'
        );
    }

    public function destroy(Request $request, ClassPaymentType $classPaymentType): JsonResponse
    {
        if ($classPaymentType->institute_id !== $request->user()->institute_id) {
            return $this->error('Payment type configuration not found in your institute.', 404);
        }

        $classPaymentType->delete();

        return $this->success(null, 'Class payment type configuration deleted.');
    }
}
