import { AuthPage } from "@/modules/identity/auth-page";

export default function StudentSignup({ searchParams }: PageProps<"/signup">)
{
    return <AuthPage portal="student" mode="signup" callbackUrl={searchParams.then((params) => params.callbackURL)} />;
}
