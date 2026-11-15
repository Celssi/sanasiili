'use client';

import { Center, Spinner } from '@chakra-ui/react';
import { useAuth } from '@/context/AuthContext';
import LoginPage from '@/components/LoginPage';
import { StudyApp } from '@/components/StudyApp';

export default function HomePage() {
  const { user, loading, isAllowedUser } = useAuth();

  if (loading) {
    return (
      <Center minH="100dvh" bg="bg.canvas">
        <Spinner color="orange.solid" />
      </Center>
    );
  }

  if (!user || !isAllowedUser(user.email)) {
    return <LoginPage />;
  }

  return <StudyApp />;
}
