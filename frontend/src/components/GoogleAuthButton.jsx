import { GoogleLogin } from "@react-oauth/google";
import toast from "react-hot-toast";
import { useAuthStore } from "../zustand/useAuthStore.js";

const GoogleAuthButton = ({ text = "signin_with" }) => {
  const { googleLogin } = useAuthStore();

  return (
    <div className="flex justify-center">
      <GoogleLogin
        onSuccess={(res) => {
          if (res.credential) googleLogin(res.credential);
          else toast.error("Google did not return a credential");
        }}
        onError={() => {
          toast.error("Google sign-in popup failed. Check Client ID and origins.");
        }}
        text={text}
        theme="filled_black"
        size="large"
        shape="rectangular"
        width="320"
      />
    </div>
  );
};

export default GoogleAuthButton;
