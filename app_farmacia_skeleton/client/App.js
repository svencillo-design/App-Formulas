import React, {useState} from 'react';
import { View, Button, Image, Text, ScrollView } from 'react-native';
import * as ImagePicker from 'react-native-image-picker';
import { PDFDocument } from 'pdf-lib';
import RNFS from 'react-native-fs';
import axios from 'axios';

export default function App(){
  const [photos, setPhotos] = useState([]);
  const [position, setPosition] = useState(null);

  const takePhoto = () => {
    ImagePicker.launchCamera({ mediaType: 'photo' }, (response) => {
      if(response.didCancel || response.errorCode) return;
      const uri = response.assets[0].uri;
      setPhotos(prev => [...prev, uri]);
    });
  };

  const createPdfAndUpload = async () => {
    if(photos.length === 0) return;
    const pdfDoc = await PDFDocument.create();
    for(const uri of photos){
      const b64 = await RNFS.readFile(uri, 'base64');
      const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
      const img = await pdfDoc.embedJpg(bytes);
      const page = pdfDoc.addPage([img.width, img.height]);
      page.drawImage(img, { x:0, y:0, width: img.width, height: img.height });
    }
    const pdfBytes = await pdfDoc.save();
    const path = RNFS.DocumentDirectoryPath + '/upload.pdf';
    await RNFS.writeFile(path, Buffer.from(pdfBytes).toString('base64'), 'base64');

    const form = new FormData();
    form.append('pharmacy_id', 'replace-pharmacy-id');
    form.append('pdf', {
      uri: 'file://' + path,
      type: 'application/pdf',
      name: '#REPLACE_12345_order.pdf'
    });

    try{
      const res = await axios.post('http://localhost:3000/api/v1/orders', form, { headers:{ 'Content-Type':'multipart/form-data' }});
      setPosition(res.data.position);
    }catch(e){
      console.error(e);
    }
  };

  return (
    <ScrollView style={{ padding: 20 }}>
      <Button title="Tomar foto" onPress={takePhoto} />
      <View style={{ flexDirection:'row', flexWrap:'wrap', marginVertical:10 }}>
        {photos.map((p,i)=> <Image key={i} source={{ uri: p }} style={{ width:100, height:100, margin:4 }} />)}
      </View>
      <Button title="Crear PDF y Enviar" onPress={createPdfAndUpload} />
      {position && <Text>Tu posición en la cola: {position}</Text>}
    </ScrollView>
  );
}
