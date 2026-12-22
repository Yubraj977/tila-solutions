"use client";

import { deleteCourse } from "../actions";

export function DeleteCourseForm({ id, title }: { id: string; title: string }) {
  return (
    <form
      action={deleteCourse}
      onSubmit={(e) => {
        const ok = window.confirm(
          `Delete “${title}” and all its lessons and files? This can’t be undone. If students have paid for it, it is unpublished instead.`,
        );
        if (!ok) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="link text-sm text-danger">Delete this course and its files (unpublishes it if anyone has paid)</button>
    </form>
  );
}
