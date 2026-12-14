export function SignOutButton() {
  return (
    <form action="/auth/sign-out" method="post">
      <button type="submit" className="text-sm text-stone-600 underline">
        Sign out
      </button>
    </form>
  );
}
