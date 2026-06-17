---
name: Form auto-fill timing
description: Why useEffect-based form auto-fill fails in e2e tests and how to fix it
---

## Rule
Use synchronous `onValueChange` to auto-fill related form fields. Never use `useEffect` to set a form field based on another field's value.

**Why:** React's `useEffect` fires *after* the render that follows a state change. A fast test agent (or real user clicking quickly) can trigger form submission between the triggering change and the effect firing, so the auto-filled value is never captured in `handleSubmit`. This causes the value to be saved as undefined/null silently.

**How to apply:**
Instead of:
```tsx
const watched = form.watch("status");
useEffect(() => {
  if (watched === "applied" && !form.getValues("appliedDate")) {
    form.setValue("appliedDate", format(new Date(), "yyyy-MM-dd"));
  }
}, [watched, form]);
```

Do:
```tsx
<Select
  onValueChange={(value) => {
    field.onChange(value);
    if (value === "applied" && !form.getValues("appliedDate")) {
      form.setValue("appliedDate", format(new Date(), "yyyy-MM-dd"));
    }
  }}
  value={field.value}
>
```

## Related: edit vs. add dialogs
- Edit panels that reopen for existing data should NOT auto-fill fields — they should always show what's stored.
- Auto-fill only belongs in the "Add" / create dialog, and only as synchronous `onValueChange`.
- A `useEffect` in an EditPanel that auto-fills based on current status will overwrite a user-cleared value every time the panel mounts (e.g., clearing the date then reopening shows it refilled).
