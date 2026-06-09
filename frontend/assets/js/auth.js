function requireAuth(allowedRoles = []) {
  const token = getToken();
  const user = getStoredUser();

  if (!token || !user) {
    window.location.href = getLoginPath();
    return null;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    window.location.href = getDashboardPath(user.role);
    return null;
  }

  setUserInfo();
  return user;
}
