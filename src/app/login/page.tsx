import { AuthPage } from "@/modules/identity/auth-page";

export default function StudentLogin({ searchParams }: PageProps<"/login">)
{
    return <AuthPage portal="student" mode="login" callbackUrl={searchParams.then((params) => params.callbackURL)} />;
}
