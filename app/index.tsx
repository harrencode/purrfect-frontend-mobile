import { Redirect } from "expo-router";
import { useAuthContext } from "../src/context/AuthContext";

export default function Index() {
  const { token } = useAuthContext();

  if (!token) {
    return <Redirect href="/signin" />;
  }

  return <Redirect href="/home" />;
}
