<?php

namespace App\Services;

use App\Models\SupervisorCapacityHistory;
use App\Models\SupervisorProfile;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Service encapsulating business operations for Supervisor Profiles and Tags.
 * Source: FR-05, FR-06, FR-07, BR-02.
 */
class SupervisorService
{
    /**
     * Create a new supervisor profile with initial capacity logging and tag attachments.
     */
    public function createProfile(array $data, User $creator): SupervisorProfile
    {
        return DB::transaction(function () use ($data, $creator) {
            $profile = SupervisorProfile::create([
                'user_id'                    => $data['user_id'],
                'capacity'                   => $data['capacity'],
                'bio'                        => $data['bio'] ?? null,
                'is_accepting_registrations' => $data['is_accepting_registrations'] ?? false,
            ]);

            // Log initial capacity in history
            SupervisorCapacityHistory::create([
                'supervisor_profile_id' => $profile->id,
                'old_capacity'          => null,
                'new_capacity'          => $profile->capacity,
                'changed_by'            => $creator->id,
            ]);

            if (! empty($data['tag_ids'])) {
                $profile->tags()->sync($data['tag_ids']);
            }

            return $profile->load(['user', 'tags']);
        });
    }

    /**
     * Update an existing supervisor profile.
     */
    public function updateProfile(SupervisorProfile $profile, array $data, User $updater): SupervisorProfile
    {
        return DB::transaction(function () use ($profile, $data, $updater) {
            // Check capacity adjustment
            if (isset($data['capacity']) && $data['capacity'] !== $profile->capacity) {
                SupervisorCapacityHistory::create([
                    'supervisor_profile_id' => $profile->id,
                    'old_capacity'          => $profile->capacity,
                    'new_capacity'          => $data['capacity'],
                    'changed_by'            => $updater->id,
                ]);

                $profile->capacity = $data['capacity'];
            }

            if (array_key_exists('bio', $data)) {
                $profile->bio = $data['bio'];
            }

            if (array_key_exists('is_accepting_registrations', $data)) {
                $profile->is_accepting_registrations = $data['is_accepting_registrations'];
            }

            $profile->save();

            if (isset($data['tag_ids'])) {
                $profile->tags()->sync($data['tag_ids']);
            }

            return $profile->load(['user', 'tags']);
        });
    }

    /**
     * Explicitly update the capacity and log the change in history.
     */
    public function updateCapacity(SupervisorProfile $profile, int $newCapacity, User $updater): SupervisorProfile
    {
        if ($newCapacity <= 0) {
            throw ValidationException::withMessages([
                'capacity' => ['يجب أن تكون السعة أكبر من صفر.'],
            ]);
        }

        return DB::transaction(function () use ($profile, $newCapacity, $updater) {
            if ($profile->capacity !== $newCapacity) {
                SupervisorCapacityHistory::create([
                    'supervisor_profile_id' => $profile->id,
                    'old_capacity'          => $profile->capacity,
                    'new_capacity'          => $newCapacity,
                    'changed_by'            => $updater->id,
                ]);

                $profile->update(['capacity' => $newCapacity]);
            }

            return $profile->load(['user', 'tags']);
        });
    }

    /**
     * Attach a tag to the supervisor's profile.
     * Prevents duplication.
     */
    public function addTag(SupervisorProfile $profile, string|int $tagInput): Tag
    {
        if (is_numeric($tagInput)) {
            $tag = Tag::findOrFail($tagInput);
        } else {
            $trimmed = trim($tagInput);
            if (empty($trimmed)) {
                throw ValidationException::withMessages([
                    'name' => ['اسم الوسم مطلوب.'],
                ]);
            }
            $tag = Tag::firstOrCreate(['name' => $trimmed]);
        }

        // Avoid duplicate association
        if (! $profile->tags()->where('tags.id', $tag->id)->exists()) {
            $profile->tags()->attach($tag->id);
        }

        return $tag;
    }

    /**
     * Remove a tag from the supervisor profile.
     */
    public function removeTag(SupervisorProfile $profile, Tag $tag): void
    {
        $profile->tags()->detach($tag->id);
    }
}
