// // Shared in-memory data store for demo purposes
// // In production, this would be replaced with a database

// interface Booking {
//   id: string
//   title: string
//   date: string
//   time: string
//   status: "pending" | "approved" | "rejected"
// }

// class DataStore {
//   private bookings: Booking[] = []

//   getBookings(): Booking[] {
//     console.log("Getting all bookings:", this.bookings) // Debug log
//     return this.bookings
//   }

//   addBooking(booking: Omit<Booking, "id">): Booking {
//     const newBooking: Booking = {
//       id: Date.now().toString(),
//       ...booking,
//     }
//     this.bookings.push(newBooking)
//     console.log("Added booking:", newBooking) // Debug log
//     console.log("All bookings after add:", this.bookings) // Debug log
//     return newBooking
//   }

//   updateBooking(id: string, updates: Partial<Booking>): Booking | null {
//     console.log("Updating booking with ID:", id, "Updates:", updates) // Debug log
//     console.log("Current bookings:", this.bookings) // Debug log

//     const index = this.bookings.findIndex((booking) => booking.id === id)
//     console.log("Found booking at index:", index) // Debug log

//     if (index === -1) {
//       return null
//     }

//     this.bookings[index] = { ...this.bookings[index], ...updates }
//     console.log("Updated booking:", this.bookings[index]) // Debug log
//     return this.bookings[index]
//   }

//   getBookingById(id: string): Booking | null {
//     const booking = this.bookings.find((booking) => booking.id === id) || null
//     console.log("Getting booking by ID:", id, "Found:", booking) // Debug log
//     return booking
//   }
// }

// // Export a singleton instance
// export const dataStore = new DataStore()




// Shared in-memory data store for demo purposes
// In production, this would be replaced with a database

interface Content {
  id: string
  title: string
  description: string
  platform: "tiktok" | "instagram"
  mediaType: "image" | "video"
  url: string
  status: "pending" | "approved" | "rejected"
  createdAt: string
}

class ContentStore {
  private contents: Content[] = []

  getContents(): Content[] {
    return this.contents
  }

  addContent(content: Omit<Content, "id" | "createdAt">): Content {
    const newContent: Content = {
      id: Date.now().toString(),
      ...content,
      createdAt: new Date().toISOString(),
    }
    this.contents.push(newContent)
    return newContent
  }

  updateContent(id: string, updates: Partial<Content>): Content | null {
    const index = this.contents.findIndex((content) => content.id === id)
    if (index === -1) {
      return null
    }
    this.contents[index] = { ...this.contents[index], ...updates }
    return this.contents[index]
  }

  getContentById(id: string): Content | null {
    return this.contents.find((content) => content.id === id) || null
  }
}

// Export a singleton instance
export const contentStore = new ContentStore()
