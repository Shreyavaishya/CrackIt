import Link from 'next/link'
import Image from "next/image";
import  { ReactNode } from 'react'
import { isAuthenticated } from '@/lib/actions/auth.action';
import { redirect } from 'next/navigation';

const RootLayout = async ({children}: {children: ReactNode}) => {
  const isUserAuthenticated = await isAuthenticated();
  if (!isUserAuthenticated) redirect("/sign-in");

  return (
    <div className='root-layout'>
    <nav>
        <Link href="/" className="flex items-center gap-2">
        <Image
  src="/logo.png"
  alt="CrackIt logo"
  width={45}
  height={45}
  className="h-[45px] w-auto object-contain"
/>
        <h2 className="text-primary-100"> CrackIt </h2>
        </Link>
    </nav>
      {children}
    </div>
  )
}

export default RootLayout
