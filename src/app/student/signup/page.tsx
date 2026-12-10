import { AuthPage } from "@/modules/identity/auth-page";

export default function StudentSignup({ searchParams }: PageProps<"/student/signup">)
{
    return <AuthPage portal="student" mode="signup" next={searchParams.then((params) => params.next)} />;
}
