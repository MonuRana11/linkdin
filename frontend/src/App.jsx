import { lazy, Suspense, useEffect } from "react";
import { Route, Routes, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import AppLayout from "./components/AppLayout";
import { FullPageSpinner, GuestRoute, ProtectedRoute, RecruiterRoute } from "./components/ProtectedRoute";
import { fetchMe, clearUser } from "./store/authSlice";
import { setUnauthorizedHandler } from "./api/client";
import { disconnectSocket } from "./socket/socket";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import NotFound from "./pages/NotFound";

const Home = lazy(() => import("./pages/Home"));
const Profile = lazy(() => import("./pages/Profile"));
const EditProfile = lazy(() => import("./pages/EditProfile"));
const Network = lazy(() => import("./pages/Network"));
const Connections = lazy(() => import("./pages/Connections"));
const Notifications = lazy(() => import("./pages/Notifications"));
const Messaging = lazy(() => import("./pages/Messaging"));
const Jobs = lazy(() => import("./pages/Jobs"));
const JobDetails = lazy(() => import("./pages/JobDetails"));
const CreateJob = lazy(() => import("./pages/CreateJob"));
const SearchResults = lazy(() => import("./pages/SearchResults"));
const PostPage = lazy(() => import("./pages/PostPage"));

export default function App() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    dispatch(fetchMe());
    // A 401 from any protected call (expired/invalid session) sends the user back to login.
    setUnauthorizedHandler(() => { disconnectSocket(); dispatch(clearUser()); navigate("/login", { replace: true }); });
  }, [dispatch, navigate]);

  return (
    <Suspense fallback={<FullPageSpinner />}>
      <Routes>
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route index element={<Home />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/profile/edit" element={<EditProfile />} />
            <Route path="/profile/:id" element={<Profile />} />
            <Route path="/network" element={<Network />} />
            <Route path="/connections" element={<Connections />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/messaging" element={<Messaging />} />
            <Route path="/messaging/:userId" element={<Messaging />} />
            <Route path="/jobs" element={<Jobs />} />
            <Route element={<RecruiterRoute />}><Route path="/jobs/new" element={<CreateJob />} /></Route>
            <Route path="/jobs/:id" element={<JobDetails />} />
            <Route path="/search" element={<SearchResults />} />
            <Route path="/posts/:id" element={<PostPage />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
