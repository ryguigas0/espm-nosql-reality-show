const express = require('express');
const { connectToDatabase } = require('./database');

const router = express.Router();

// GET /premios - exibir o nome dos reality shows, o nome de seus participantes e os prêmios já recebidos por cada um deles
router.get('/premios', async (req, res) => {
  try {
    const db = await connectToDatabase();
    const realityShows = await db.collection('reality_shows').find({}, {
      projection: {
        nome_reality: 1,
        'participantes._id': 1,
        'participantes.nome_participante': 1,
        'participantes.premios_ganhos': 1
      }
    }).toArray();

    res.json(realityShows);
  } catch (err) {
    console.error('Error fetching premios:', err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

// GET /idade/:nome_reality - exibir qual é o participante mais novo e o mais velho
router.get('/idade/:nome_reality', async (req, res) => {
  try {
    const db = await connectToDatabase();
    const { nome_reality } = req.params;

    const realityShow = await db.collection('reality_shows').findOne(
      { nome_reality },
      { projection: { _id: 0, 'participantes.nome_participante': 1, 'participantes.data_nascimento': 1 } }
    );

    if (!realityShow || !realityShow.participantes || realityShow.participantes.length === 0) {
      return res.status(404).json({ message: 'Reality show or participants not found' });
    }

    const participantesComIdade = realityShow.participantes.map(p => {
      const birthDate = new Date(p.data_nascimento);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const m = today.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      return { nome: p.nome_participante, idade: age };
    });

    if (participantesComIdade.length === 0) {
        return res.status(404).json({ message: 'No participants found to calculate age' });
    }

    const maisNovo = participantesComIdade.reduce((min, p) => p.idade < min.idade ? p : min, participantesComIdade[0]);
    const maisVelho = participantesComIdade.reduce((max, p) => p.idade > max.idade ? p : max, participantesComIdade[0]);

    res.json({ nome_reality, maisNovo, maisVelho });

  } catch (err) {
    console.error('Error fetching age data:', err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

// GET /maior/:valor - exibir o nome da emissora e o nome do reality onde alguém tenha ganho um prêmio maior ou igual ao valor informado
router.get('/maior/:valor', async (req, res) => {
  try {
    const db = await connectToDatabase();
    const valor = parseInt(req.params.valor, 10);

    if (isNaN(valor)) {
      return res.status(400).json({ message: 'Invalid value provided' });
    }

    const pipeline = [
      { $unwind: '$participantes' },
      { $unwind: '$participantes.premios_ganhos' },
      { $match: { 'participantes.premios_ganhos.valor': { $gte: valor } } },
      {
        $group: {
          _id: { 
            nome_reality: '$nome_reality', 
            emissora: '$emissora' 
          }
        }
      },
      {
        $project: {
          _id: 0,
          nome_reality: '$_id.nome_reality',
          emissora: '$_id.emissora'
        }
      }
    ];

    const result = await db.collection('reality_shows').aggregate(pipeline).toArray();
    res.json(result);

  } catch (err) {
    console.error('Error fetching data for maior valor:', err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

// GET /total - exibir o total de prêmios distribuídos por reality show
router.get('/total', async (req, res) => {
  try {
    const db = await connectToDatabase();
    const pipeline = [
      { $unwind: '$participantes' },
      { $unwind: '$participantes.premios_ganhos' },
      {
        $group: {
          _id: '$nome_reality',
          total_premios: { $sum: 1 }
        }
      },
      {
        $project: {
          _id: 0,
          nome_reality: '$_id',
          total_premios: 1
        }
      }
    ];

    const result = await db.collection('reality_shows').aggregate(pipeline).toArray();
    res.json(result);

  } catch (err) {
    console.error('Error fetching total premios:', err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

// GET /audiencia - exibir o nome e o total de pontos de audiência das emissoras
router.get('/audiencia', async (req, res) => {
  try {
    const db = await connectToDatabase();
    const pipeline = [
      {
        $group: {
          _id: '$emissora',
          total_audiencia: { $sum: '$audiencia' }
        }
      },
      {
        $project: {
          _id: 0,
          emissora: '$_id',
          total_audiencia: 1
        }
      }
    ];

    const result = await db.collection('reality_shows').aggregate(pipeline).toArray();
    res.json(result);

  } catch (err) {
    console.error('Error fetching audiencia:', err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

// POST /votar/:reality_id/:participante_id - incrementa o voto de um participante
router.post('/votar/:reality_id/:participante_id', async (req, res) => {
  try {
    const db = await connectToDatabase();
    const { reality_id, participante_id } = req.params;

    const result = await db.collection('reality_shows').updateOne(
      { 
        _id: new (require('mongodb').ObjectId)(reality_id), 
        'participantes._id': new (require('mongodb').ObjectId)(participante_id) 
      },
      { $inc: { 'participantes.$.votos': 1 } }
    );

    if (result.modifiedCount === 0) {
      return res.status(404).json({ message: 'Reality show or participant not found' });
    }

    res.status(200).json({ message: 'Vote registered successfully' });
  } catch (err) {
    console.error('Error registering vote:', err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

// GET /votos/:reality_id - retorna os votos de um reality show
router.get('/votos/:reality_id', async (req, res) => {
  try {
    const db = await connectToDatabase();
    const { reality_id } = req.params;

    const realityShow = await db.collection('reality_shows').findOne(
      { _id: new (require('mongodb').ObjectId)(reality_id) },
      {
        projection: {
          _id: 0,
          nome_reality: 1,
          'participantes.nome_participante': 1,
          'participantes.votos': 1
        }
      }
    );

    if (!realityShow) {
      return res.status(404).json({ message: 'Reality show not found' });
    }

    res.json(realityShow);
  } catch (err) {
    console.error('Error fetching votes:', err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

module.exports = router;
