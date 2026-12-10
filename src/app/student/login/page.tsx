import { AuthPage } from "@/modules/identity/auth-page";

export default function StudentLogin({ searchParams }: PageProps<"/student/login">)
{
    return <AuthPage portal="student" mode="login" next={searchParams.then((params) => params.next)} />;
}
