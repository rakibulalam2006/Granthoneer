import {
  RegistrationFlowError,
  requestRegistrationOtp as sendRegistrationOtp,
  resendRegistrationOtp as sendResendOtp,
  verifyRegistrationOtp as completeRegistration,
} from '../services/registrationService.js'
import { validateRegistration } from '../services/registrationValidation.js'

function sendError(response, error, fallbackMessage, operation) {
  if (error instanceof RegistrationFlowError) {
    return response.status(error.status).json({ message: error.message })
  }
  console.error(`${operation} failed:`, error)
  return response.status(500).json({ message: fallbackMessage })
}

export async function requestRegistrationOtp(request, response) {
  const validationError = validateRegistration(request.body)
  if (validationError) {
    return response.status(400).json({ message: validationError })
  }
  try {
    const result = await sendRegistrationOtp(request.body)
    return response.status(200).json({
      message: 'আপনার ইমেইলে যাচাইকরণ কোড পাঠানো হয়েছে।',
      ...result,
    })
  } catch (error) {
    return sendError(
      response,
      error,
      'যাচাইকরণ কোড পাঠানো যায়নি। পরে আবার চেষ্টা করুন।',
      'Registration OTP request'
    )
  }
}

export async function resendRegistrationOtp(request, response) {
  const validationError = validateRegistration(request.body)
  if (validationError) {
    return response.status(400).json({ message: validationError })
  }
  try {
    const result = await sendResendOtp(request.body)
    return response.status(200).json({
      message: 'নতুন যাচাইকরণ কোড আপনার ইমেইলে পাঠানো হয়েছে।',
      ...result,
    })
  } catch (error) {
    return sendError(
      response,
      error,
      'নতুন যাচাইকরণ কোড পাঠানো যায়নি। পরে আবার চেষ্টা করুন।',
      'Registration OTP resend'
    )
  }
}

export async function verifyRegistrationOtp(request, response) {
  const { email, code } = request.body ?? {}
  if (
    typeof email !== 'string' ||
    email.trim().length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    typeof code !== 'string' ||
    !/^\d{6}$/.test(code)
  ) {
    return response
      .status(400)
      .json({ message: 'সঠিক ইমেইল ও ৬ সংখ্যার OTP দিন।' })
  }

  try {
    const result = await completeRegistration(email, code)
    return response.status(201).json(result)
  } catch (error) {
    return sendError(
      response,
      error,
      'নিবন্ধন সম্পন্ন করা যায়নি। পরে আবার চেষ্টা করুন।',
      'Registration OTP verification'
    )
  }
}
