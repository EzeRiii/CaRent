import { lazy, Suspense } from "react";
import { Routes, Route, Outlet, Navigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import GuestOnlyRoute from "./GuestOnlyRoute";
import Spinner from "../components/common/Spinner/Spinner";
import { ROUTES } from "../constants/routePaths";

// The first screens people see load with the app. Everything else loads when it is opened.
import HomePage from "../pages/HomePage/HomePage";
import BrowsePage from "../pages/BrowsePage/BrowsePage";
import Login from "../pages/Login";
import Register from "../pages/Register";

const MessagesPage = lazy(() => import("../pages/MessagesPage/MessagesPage"));
const CreateListingPage = lazy(() => import("../pages/CreateListingPage/CreateListingPage"));
const SavedPage = lazy(() => import("../pages/SavedPage/SavedPage"));
const ListingDetailPage = lazy(() => import("../pages/ListingDetailPage/ListingDetailPage"));
const EditListingPage = lazy(() => import("../pages/EditListingPage/EditListingPage"));
const ProfilePage = lazy(() => import("../pages/ProfilePage/ProfilePage"));
const EditProfilePage = lazy(() => import("../pages/EditProfilePage/EditProfilePage"));
const NotFoundPage = lazy(() => import("../pages/NotFoundPage/NotFoundPage"));
const UserProfilePage = lazy(() => import("../pages/UserProfilePage/UserProfilePage"));
const BookingsPage = lazy(() => import("../pages/BookingsPage/BookingsPage"));
const SettingsPage = lazy(() => import("../pages/SettingsPage/SettingsPage"));

// Wraps a group of routes so the login check is written once
function RequireLogin() {
  return (
    <ProtectedRoute>
      <Outlet />
    </ProtectedRoute>
  );
}

function GuestOnly() {
  return (
    <GuestOnlyRoute>
      <Outlet />
    </GuestOnlyRoute>
  );
}

export default function AppRouter() {
  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        {/* Public: guests can see these */}
        <Route path={ROUTES.HOME} element={<HomePage />} />
        <Route path={ROUTES.BROWSE} element={<BrowsePage />} />
        <Route path={ROUTES.LISTING} element={<ListingDetailPage />} />
        <Route path={ROUTES.USER_PROFILE} element={<UserProfilePage />} />

        {/* Guests only: logged-in users get redirected away */}
        <Route element={<GuestOnly />}>
          <Route path={ROUTES.LOGIN} element={<Login />} />
          <Route path={ROUTES.REGISTER} element={<Register />} />
        </Route>

        {/* Logged-in users only: guests get redirected away */}
        <Route element={<RequireLogin />}>
          <Route path={ROUTES.CREATE_LISTING} element={<CreateListingPage />} />
          <Route path={ROUTES.EDIT_LISTING} element={<EditListingPage />} />
          <Route path={ROUTES.MY_LISTINGS} element={<Navigate to={ROUTES.PROFILE} replace />} />
          <Route path={ROUTES.SAVED} element={<SavedPage />} />
          <Route path={ROUTES.BOOKINGS} element={<BookingsPage />} />
        <Route path={ROUTES.SETTINGS} element={<SettingsPage />} />
          <Route path={ROUTES.INBOX} element={<MessagesPage />} />
          <Route path={ROUTES.CHAT} element={<MessagesPage />} />
          <Route path={ROUTES.PROFILE} element={<ProfilePage />} />
          <Route path={ROUTES.EDIT_PROFILE} element={<EditProfilePage />} />
        </Route>

        {/* Anything else */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
