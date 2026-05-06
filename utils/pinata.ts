import axios from "axios";

const PINATA_JWT = process.env.NEXT_PUBLIC_PINATA_JWT;

const pinataConfig = {
  headers: {
    "Content-Type": "multipart/form-data",
    Authorization: `Bearer ${PINATA_JWT}`,
  },
};

export const uploadToPinata = async (file: File) => {
  const formData = new FormData();
  formData.append("file", file);

  const metadata = JSON.stringify({
    name: file.name,
    keyvalues: { description: "Video uploaded via Pinata" },
  });

  formData.append("pinataMetadata", metadata);

  const options = JSON.stringify({
    cidVersion: 1,
  });

  formData.append("pinataOptions", options);

  try {
    const res = await axios.post(
      "https://api.pinata.cloud/pinning/pinFileToIPFS",
      formData,
      pinataConfig
    );
    return res.data;
  } catch (error) {
    console.error("Error uploading to Pinata:", error);
    throw error;
  }
};
