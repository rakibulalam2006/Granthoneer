import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  BookValidationError,
  normalizeBookInput,
} from '../lib/bookValidation.js'

const validBook = {
  title: 'নদীর নাম',
  subtitle: '',
  description: 'একটি উপন্যাসের বিবরণ।',
  category: 'উপন্যাস',
  language: 'বাংলা',
  coverUrl: '',
  tags: ['নদী', 'স্মৃতি'],
  chapters: [{ title: 'প্রথম অধ্যায়', content: 'অধ্যায়ের লেখা' }],
  status: 'draft',
}

test('book input is normalized and allows only configured categories and statuses', () => {
  assert.deepEqual(normalizeBookInput(validBook, ['উপন্যাস']), {
    ...validBook,
    title: 'নদীর নাম',
    category: 'উপন্যাস',
    chapters: [{ title: 'প্রথম অধ্যায়', content: 'অধ্যায়ের লেখা', order: 0 }],
  })
  assert.throws(
    () => normalizeBookInput({ ...validBook, category: 'অজানা' }, ['উপন্যাস']),
    BookValidationError
  )
  assert.throws(
    () => normalizeBookInput({ ...validBook, status: 'public' }, ['উপন্যাস']),
    BookValidationError
  )
})

test('book input rejects empty required fields and incomplete chapters', () => {
  assert.throws(
    () => normalizeBookInput({ ...validBook, title: '  ' }, ['উপন্যাস']),
    /বইয়ের নাম/
  )
  assert.throws(
    () =>
      normalizeBookInput(
        { ...validBook, chapters: [{ title: '', content: 'লেখা' }] },
        ['উপন্যাস']
      ),
    /অধ্যায়ের শিরোনাম/
  )
})

test('book input accepts only uploaded image paths', () => {
  assert.throws(
    () =>
      normalizeBookInput(
        { ...validBook, coverUrl: 'data:image/png;base64,abc' },
        ['উপন্যাস']
      ),
    /প্রচ্ছদ/
  )
})
